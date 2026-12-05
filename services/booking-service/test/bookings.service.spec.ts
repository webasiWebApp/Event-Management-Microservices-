import { BookingStatus } from '../src/bookings/booking.entity';
import { BookingsService } from '../src/bookings/bookings.service';
import { EventsService } from '../src/events/events.service';

describe('booking rules', () => {
  const user = { id: 'client-1', role: 'CLIENT' as const };
  const event = { id: 'event-1', ownerUserId: 'client-1', date: '2027-03-15', bookings: [] as any[] };
  let repo: any, events: any, publisher: any, service: BookingsService, fetchMock: jest.SpyInstance;
  const reply = (status: number, body: unknown = {}) => fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));

  beforeEach(() => {
    repo = { create: jest.fn((x) => x), save: jest.fn(async (x) => ({ id: 'booking-1', ...x })), findOne: jest.fn(), update: jest.fn() };
    events = { findOwned: jest.fn().mockResolvedValue(event) };
    publisher = { publish: jest.fn() };
    service = new BookingsService(repo, events, { get: (_: string, fallback: string) => fallback } as any, publisher);
    fetchMock = jest.spyOn(global, 'fetch');
  });
  afterEach(() => jest.restoreAllMocks());

  it('takes price and vendor from the vendor service and publishes the request', async () => {
    reply(200, { vendorId: 'vendor-1', price: 2500, vendorStatus: 'APPROVED' });
    await expect(service.create('event-1', user, 'package-1')).resolves.toMatchObject({ price: 2500, vendorId: 'vendor-1', clientId: 'client-1' });
    expect(publisher.publish).toHaveBeenCalledWith('booking.requested', expect.objectContaining({ bookingId: 'booking-1', date: '2027-03-15' }));
  });

  it.each([
    [404, {}, 404],
    [500, {}, 503],
    [200, { vendorStatus: 'PENDING' }, 409],
  ])('vendor reply %i %j gives %i and saves nothing', async (status, body, expected) => {
    reply(status, body);
    await expect(service.create('event-1', user, 'package-1')).rejects.toMatchObject({ status: expected });
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('blocks another vendor from accepting', async () => {
    repo.findOne.mockResolvedValue({ id: 'booking-1', vendorId: 'vendor-1', event });
    reply(200, { ownerUserId: 'someone-else' });
    await expect(service.accept('booking-1', { id: 'vendor-user', role: 'VENDOR' })).rejects.toMatchObject({ status: 403 });
    expect(repo.update).not.toHaveBeenCalled();
  });

  it('cancels only own bookings, and only while active', async () => {
    repo.findOne.mockResolvedValue({ id: 'booking-1', clientId: 'client-1', status: BookingStatus.DECLINED, event });
    await expect(service.cancel('booking-1', { id: 'other', role: 'CLIENT' })).rejects.toMatchObject({ status: 403 });
    repo.update.mockResolvedValue({ affected: 0 });
    await expect(service.cancel('booking-1', user)).rejects.toMatchObject({ status: 409 });
    expect(publisher.publish).not.toHaveBeenCalled();
  });

  it('refuses a date change while bookings are active', async () => {
    const eventRepo: any = { findOne: jest.fn().mockResolvedValue({ ...event, bookings: [{ status: BookingStatus.ACCEPTED }] }), save: jest.fn() };
    await expect(new EventsService(eventRepo, publisher).update('event-1', 'client-1', { date: '2027-04-01' })).rejects.toMatchObject({ status: 409 });
    expect(eventRepo.save).not.toHaveBeenCalled();
    expect(publisher.publish).not.toHaveBeenCalled();
  });

  it('publishes event.updated without the budget', async () => {
    const eventRepo: any = { findOne: jest.fn().mockResolvedValue({ ...event, budget: 9000 }), save: jest.fn() };
    await new EventsService(eventRepo, publisher).update('event-1', 'client-1', { location: 'Kandy' });
    expect(publisher.publish).toHaveBeenCalledWith('event.updated', expect.objectContaining({ eventId: 'event-1' }));
    expect(publisher.publish.mock.calls[0][1]).not.toHaveProperty('budget');
  });

  it('hides the client budget from the vendor', async () => {
    reply(200, { ownerUserId: 'vendor-user' });
    repo.find = jest.fn().mockResolvedValue([{ id: 'booking-1', event: { ...event, budget: 9000 } }]);
    const [booking] = await service.findForVendor('vendor-1', { id: 'vendor-user', role: 'VENDOR' });
    expect(booking.event).not.toHaveProperty('budget');
  });
});
