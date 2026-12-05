import { Injectable, Logger } from '@nestjs/common';
import { RabbitSubscribe } from '@golevelup/nestjs-rabbitmq';
import {
  BookingEvent, EVENT_EXCHANGE, EventUpdatedEvent, GuestInvitedEvent, GuestReminderRequestedEvent, GuestRsvpReceivedEvent,
  PaymentEvent, ROUTING_KEYS, VendorApprovedEvent,
} from '../common/events';
import { NotificationsService } from '../notifications/notifications.service';

// One durable queue per routing key, so each message reaches the handler written for it.
const on = (routingKey: string) => ({ exchange: EVENT_EXCHANGE, routingKey, queue: `notification-service.${routingKey}`, queueOptions: { durable: true } });

@Injectable()
export class EventConsumers {
  private readonly logger = new Logger(EventConsumers.name);
  constructor(private readonly notifications: NotificationsService) {}

  private consumed(routingKey: string) { this.logger.log(`Consumed ${routingKey}`); }

  @RabbitSubscribe(on(ROUTING_KEYS.VENDOR_APPROVED)) async vendorApproved(e: VendorApprovedEvent) { this.consumed(ROUTING_KEYS.VENDOR_APPROVED); await this.notifications.onVendorReviewed(ROUTING_KEYS.VENDOR_APPROVED, e); }
  @RabbitSubscribe(on(ROUTING_KEYS.VENDOR_REJECTED)) async vendorRejected(e: VendorApprovedEvent) { this.consumed(ROUTING_KEYS.VENDOR_REJECTED); await this.notifications.onVendorReviewed(ROUTING_KEYS.VENDOR_REJECTED, e); }

  @RabbitSubscribe(on(ROUTING_KEYS.BOOKING_REQUESTED)) async bookingRequested(e: BookingEvent) { this.consumed(ROUTING_KEYS.BOOKING_REQUESTED); await this.notifications.onBooking(ROUTING_KEYS.BOOKING_REQUESTED, e); }
  @RabbitSubscribe(on(ROUTING_KEYS.BOOKING_ACCEPTED)) async bookingAccepted(e: BookingEvent) { this.consumed(ROUTING_KEYS.BOOKING_ACCEPTED); await this.notifications.onBooking(ROUTING_KEYS.BOOKING_ACCEPTED, e); }
  @RabbitSubscribe(on(ROUTING_KEYS.BOOKING_DECLINED)) async bookingDeclined(e: BookingEvent) { this.consumed(ROUTING_KEYS.BOOKING_DECLINED); await this.notifications.onBooking(ROUTING_KEYS.BOOKING_DECLINED, e); }
  @RabbitSubscribe(on(ROUTING_KEYS.BOOKING_CANCELLED)) async bookingCancelled(e: BookingEvent) { this.consumed(ROUTING_KEYS.BOOKING_CANCELLED); await this.notifications.onBooking(ROUTING_KEYS.BOOKING_CANCELLED, e); }
  @RabbitSubscribe(on(ROUTING_KEYS.EVENT_UPDATED)) async eventUpdated(e: EventUpdatedEvent) { this.consumed(ROUTING_KEYS.EVENT_UPDATED); await this.notifications.onEventUpdated(e); }

  @RabbitSubscribe(on(ROUTING_KEYS.PAYMENT_COMPLETED)) async paymentCompleted(e: PaymentEvent) { this.consumed(ROUTING_KEYS.PAYMENT_COMPLETED); await this.notifications.onPayment(ROUTING_KEYS.PAYMENT_COMPLETED, e); }
  @RabbitSubscribe(on(ROUTING_KEYS.PAYMENT_FAILED)) async paymentFailed(e: PaymentEvent) { this.consumed(ROUTING_KEYS.PAYMENT_FAILED); await this.notifications.onPayment(ROUTING_KEYS.PAYMENT_FAILED, e); }
  @RabbitSubscribe(on(ROUTING_KEYS.PAYMENT_REFUNDED)) async paymentRefunded(e: PaymentEvent) { this.consumed(ROUTING_KEYS.PAYMENT_REFUNDED); await this.notifications.onPayment(ROUTING_KEYS.PAYMENT_REFUNDED, e); }

  @RabbitSubscribe(on(ROUTING_KEYS.GUEST_INVITED)) async guestInvited(e: GuestInvitedEvent) { this.consumed(ROUTING_KEYS.GUEST_INVITED); await this.notifications.onGuestInvited(e); }
  @RabbitSubscribe(on(ROUTING_KEYS.GUEST_REMINDER_REQUESTED)) async guestReminder(e: GuestReminderRequestedEvent) { this.consumed(ROUTING_KEYS.GUEST_REMINDER_REQUESTED); await this.notifications.onGuestReminder(e); }
  @RabbitSubscribe(on(ROUTING_KEYS.GUEST_RSVP_RECEIVED)) async guestRsvp(e: GuestRsvpReceivedEvent) { this.consumed(ROUTING_KEYS.GUEST_RSVP_RECEIVED); await this.notifications.onGuestRsvp(e); }
}
