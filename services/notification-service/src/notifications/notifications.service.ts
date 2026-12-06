import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  BookingEventPayload, EventUpdatedEvent, GuestContact, GuestInvitedEvent, GuestReminderRequestedEvent, GuestRsvpReceivedEvent,
  PaymentEvent, EventKeys, VendorApprovedEvent,
} from '../common/events';
import { Notification } from './entities/notification.entity';
import { EventOwner, VendorOwner } from './entities/owner.entities';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  constructor(
    @InjectRepository(Notification) private readonly notifications: Repository<Notification>,
    @InjectRepository(VendorOwner) private readonly vendorOwners: Repository<VendorOwner>,
    @InjectRepository(EventOwner) private readonly eventOwners: Repository<EventOwner>,
  ) {}

  // ---- HTTP ----

  findForUser(userId: string) {
    return this.notifications.find({ where: { recipientUserId: userId }, order: { createdAt: 'DESC' } });
  }

  async markRead(id: string, userId: string) {
    const notification = await this.notifications.findOneBy({ id });
    if (!notification) throw new NotFoundException('Notification not found');
    if (notification.recipientUserId !== userId) throw new ForbiddenException('This notification is not yours');
    notification.read = true;
    return this.notifications.save(notification);
  }

  // ---- Events ----

  async createFromEvent(key: string, payload: any): Promise<void> {
    switch (key) {
      case EventKeys.VENDOR_APPROVED:
      case EventKeys.VENDOR_REJECTED:
        await this.onVendorReviewed(key, payload);
        break;
      case EventKeys.BOOKING_REQUESTED:
      case EventKeys.BOOKING_ACCEPTED:
      case EventKeys.BOOKING_DECLINED:
      case EventKeys.BOOKING_CANCELLED:
        await this.onBooking(key, payload);
        break;
      case EventKeys.EVENT_UPDATED:
        await this.onEventUpdated(payload);
        break;
      case EventKeys.PAYMENT_COMPLETED:
      case EventKeys.PAYMENT_FAILED:
      case EventKeys.PAYMENT_REFUNDED:
        await this.onPayment(key, payload);
        break;
      case EventKeys.GUEST_INVITED:
        await this.onGuestInvited(payload);
        break;
      case EventKeys.GUEST_REMINDER_REQUESTED:
        await this.onGuestReminder(payload);
        break;
      case EventKeys.GUEST_RSVP_RECEIVED:
        await this.onGuestRsvp(payload);
        break;
      default:
        this.logger.warn(`No notification for ${key}`);
    }
  }

  async onVendorReviewed(routingKey: string, event: VendorApprovedEvent) {
    await this.vendorOwners.save({ vendorId: event.vendorId, ownerUserId: event.ownerUserId });
    const outcome = routingKey === EventKeys.VENDOR_APPROVED ? 'approved' : 'rejected';
    await this.toUser(routingKey, event.ownerUserId, `Your vendor profile "${event.businessName}" was ${outcome}.${event.note ? ` Note: ${event.note}` : ''}`);
  }

  async onBooking(routingKey: string, event: BookingEventPayload) {
    await this.eventOwners.save({ eventId: event.eventId, clientId: event.clientId });
    const on = `for ${event.bookingDate}`;
    switch (routingKey) {
      case EventKeys.BOOKING_REQUESTED:
        return this.toVendorOwner(routingKey, event.vendorId, `You have a new booking request ${on}.`);
      case EventKeys.BOOKING_ACCEPTED:
        return this.toUser(routingKey, event.clientId, `Your booking ${on} was accepted. Please complete the payment.`);
      case EventKeys.BOOKING_DECLINED:
        return this.toUser(routingKey, event.clientId, `Your booking ${on} was declined.`);
      case EventKeys.BOOKING_CANCELLED:
        await this.toUser(routingKey, event.clientId, `Your booking ${on} was cancelled.`);
        return this.toVendorOwner(routingKey, event.vendorId, `A booking ${on} was cancelled.`);
    }
  }

  // Not a notification on its own (the client made the change); it only records who owns the event.
  async onEventUpdated(event: EventUpdatedEvent) {
    await this.eventOwners.save({ eventId: event.eventId, clientId: event.clientId });
  }

  async onPayment(routingKey: string, event: PaymentEvent) {
    const amount = `${event.amount} ${event.currency}`;
    const messages = {
      [EventKeys.PAYMENT_COMPLETED]: `Your payment of ${amount} was successful.`,
      [EventKeys.PAYMENT_FAILED]: `Your payment of ${amount} failed: ${event.reason}. You can try again.`,
      [EventKeys.PAYMENT_REFUNDED]: `Your payment of ${amount} was refunded: ${event.reason}.`,
    };
    await this.toUser(routingKey, event.clientId, messages[routingKey]);
  }

  async onGuestInvited(event: GuestInvitedEvent) {
    await this.toGuest(EventKeys.GUEST_INVITED, event, `Hi ${event.name}, you are invited! RSVP here: ${event.inviteLink}`);
  }

  async onGuestReminder(event: GuestReminderRequestedEvent) {
    for (const guest of event.guests) {
      await this.toGuest(EventKeys.GUEST_REMINDER_REQUESTED, guest, `Hi ${guest.name}, please reply to your invitation: ${guest.inviteLink}`);
    }
  }

  async onGuestRsvp(event: GuestRsvpReceivedEvent) {
    const owner = await this.eventOwners.findOneBy({ eventId: event.eventId });
    if (!owner) return this.logger.warn(`No known owner for event ${event.eventId}; RSVP notification skipped`);
    await this.toUser(EventKeys.GUEST_RSVP_RECEIVED, owner.clientId, `${event.name} replied ${event.rsvpStatus} (party of ${event.partySize}).`);
  }

  // ---- Delivery ----

  private async toVendorOwner(type: string, vendorId: string, message: string) {
    const owner = await this.vendorOwners.findOneBy({ vendorId });
    if (!owner) return this.logger.warn(`No known owner for vendor ${vendorId}; ${type} notification skipped`);
    await this.toUser(type, owner.ownerUserId, message);
  }

  private toUser(type: string, recipientUserId: string, message: string) {
    return this.deliver({ type, recipientUserId, recipientContact: null, message });
  }

  private async toGuest(type: string, guest: GuestContact, message: string) {
    const contact = guest.email || guest.phone;
    if (!contact) return this.logger.warn(`Guest ${guest.guestId} has no email or phone; ${type} notification skipped`);
    await this.deliver({ type, recipientUserId: null, recipientContact: contact, message });
  }

  private async deliver(notification: Partial<Notification>) {
    const saved = await this.notifications.save(this.notifications.create(notification));
    // shortcut: mock delivery writes to the log; replace with an email/SMS provider if the assignment requires one.
    this.logger.log(`[${saved.type}] to ${saved.recipientUserId ?? saved.recipientContact}: ${saved.message}`);
    return saved;
  }
}
