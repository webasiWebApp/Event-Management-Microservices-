import { ForbiddenException } from '@nestjs/common';
import { EventListenerService } from '../src/consumers/event-listener.service';
import { EventKeys } from '../src/common/events';
import { NotificationsService } from '../src/notifications/notifications.service';

const booking = { bookingId: 'booking-1', eventId: 'event-1', vendorId: 'vendor-1', clientId: 'client-1', packageId: 'package-1', price: 25000, bookingDate: '2027-03-15' };

describe('NotificationsService', () => {
  let service: NotificationsService;
  let notifications: any;
  let vendorOwners: any;
  let eventOwners: any;
  const sent = () => notifications.save.mock.calls.map(([n]: any[]) => n);

  beforeEach(() => {
    notifications = { create: jest.fn((x) => x), save: jest.fn(async (x) => x), find: jest.fn(), findOneBy: jest.fn() };
    vendorOwners = { save: jest.fn(), findOneBy: jest.fn().mockResolvedValue({ vendorId: 'vendor-1', ownerUserId: 'vendor-user-1' }) };
    eventOwners = { save: jest.fn(), findOneBy: jest.fn().mockResolvedValue({ eventId: 'event-1', clientId: 'client-1' }) };
    service = new NotificationsService(notifications, vendorOwners, eventOwners);
  });

  it('remembers the vendor owner and tells them about the review, with the note', async () => {
    await service.onVendorReviewed(EventKeys.VENDOR_REJECTED, { vendorId: 'vendor-1', ownerUserId: 'vendor-user-1', businessName: 'Bloom', note: 'Add photos' });
    expect(vendorOwners.save).toHaveBeenCalledWith({ vendorId: 'vendor-1', ownerUserId: 'vendor-user-1' });
    expect(sent()).toEqual([expect.objectContaining({ recipientUserId: 'vendor-user-1', message: expect.stringContaining('rejected. Note: Add photos') })]);
  });

  it('sends a booking request to the vendor owner, not the vendor id', async () => {
    await service.onBooking(EventKeys.BOOKING_REQUESTED, booking);
    expect(sent()).toEqual([expect.objectContaining({ type: 'booking.requested', recipientUserId: 'vendor-user-1' })]);
    expect(eventOwners.save).toHaveBeenCalledWith({ eventId: 'event-1', clientId: 'client-1' });
  });

  it('skips the vendor notification when the owner is unknown', async () => {
    vendorOwners.findOneBy.mockResolvedValue(null);
    await service.onBooking(EventKeys.BOOKING_REQUESTED, booking);
    expect(notifications.save).not.toHaveBeenCalled();
  });

  it('notifies both the client and the vendor owner when a booking is cancelled', async () => {
    await service.onBooking(EventKeys.BOOKING_CANCELLED, booking);
    expect(sent().map((n: any) => n.recipientUserId)).toEqual(['client-1', 'vendor-user-1']);
  });

  it('tells the client about a failed payment, with the reason', async () => {
    await service.onPayment(EventKeys.PAYMENT_FAILED, { paymentId: 'p', bookingId: 'b', clientId: 'client-1', vendorId: 'v', amount: 25000, currency: 'LKR', reason: 'Declined' });
    expect(sent()).toEqual([expect.objectContaining({ recipientUserId: 'client-1', message: 'Your payment of 25000 LKR failed: Declined. You can try again.' })]);
  });

  it('sends a reminder to each guest by email or phone and skips guests with neither', async () => {
    await service.onGuestReminder({ eventId: 'event-1', guests: [
      { guestId: 'g1', name: 'Ann', email: 'ann@example.com', inviteLink: 'link1' },
      { guestId: 'g2', name: 'Ben', phone: '0771234567', inviteLink: 'link2' },
      { guestId: 'g3', name: 'Cal', inviteLink: 'link3' },
    ] });
    expect(sent().map((n: any) => [n.recipientUserId, n.recipientContact])).toEqual([[null, 'ann@example.com'], [null, '0771234567']]);
  });

  it('sends an RSVP to the event owner', async () => {
    await service.onGuestRsvp({ guestId: 'g1', eventId: 'event-1', name: 'Ann', rsvpStatus: 'YES', partySize: 2 });
    expect(sent()).toEqual([expect.objectContaining({ recipientUserId: 'client-1', message: 'Ann replied YES (party of 2).' })]);
  });

  it('routes each routing key to its message and ignores unknown ones', async () => {
    await service.createFromEvent('booking.accepted', booking);
    await service.createFromEvent('debug.test', { hello: 1 });
    expect(sent()).toEqual([expect.objectContaining({ type: 'booking.accepted', recipientUserId: 'client-1' })]);
  });

  it("does not let a user mark someone else's notification as read", async () => {
    notifications.findOneBy.mockResolvedValue({ id: 'n1', recipientUserId: 'client-1', read: false });
    await expect(service.markRead('n1', 'client-2')).rejects.toBeInstanceOf(ForbiddenException);
    expect(notifications.save).not.toHaveBeenCalled();
  });
});

it('handles queued messages one at a time, in order, even after a failure', async () => {
  const done: string[] = [];
  const listener = new EventListenerService({
    createFromEvent: async (key: string) => {
      done.push(`start ${key}`);
      await new Promise((resolve) => setTimeout(resolve, key === 'a' ? 20 : 0));
      done.push(`end ${key}`);
      if (key === 'a') throw new Error('boom');
    },
  } as any);
  jest.spyOn((listener as any).logger, 'error').mockImplementation(() => undefined);
  await Promise.all(['a', 'b'].map((routingKey) => listener.handle({}, { fields: { routingKey } } as any)));
  expect(done).toEqual(['start a', 'end a', 'start b', 'end b']);
});
