import { Injectable, Logger } from '@nestjs/common';
import { RabbitSubscribe } from '@golevelup/nestjs-rabbitmq';
import {
  BookingEventPayload, EVENTS_EXCHANGE, EventUpdatedEvent, GuestInvitedEvent, GuestReminderRequestedEvent, GuestRsvpReceivedEvent,
  PaymentEvent, EventKeys, VendorApprovedEvent,
} from '../common/events';
import { NotificationsService } from '../notifications/notifications.service';

// One durable queue per routing key, so each message reaches the handler written for it.
const on = (routingKey: string) => ({ exchange: EVENTS_EXCHANGE, routingKey, queue: `notification-service.${routingKey}`, queueOptions: { durable: true } });

@Injectable()
export class EventConsumers {
  private readonly logger = new Logger(EventConsumers.name);
  constructor(private readonly notifications: NotificationsService) {}

  private consumed(routingKey: string) { this.logger.log(`Consumed ${routingKey}`); }

  @RabbitSubscribe(on(EventKeys.VENDOR_APPROVED)) async vendorApproved(e: VendorApprovedEvent) { this.consumed(EventKeys.VENDOR_APPROVED); await this.notifications.onVendorReviewed(EventKeys.VENDOR_APPROVED, e); }
  @RabbitSubscribe(on(EventKeys.VENDOR_REJECTED)) async vendorRejected(e: VendorApprovedEvent) { this.consumed(EventKeys.VENDOR_REJECTED); await this.notifications.onVendorReviewed(EventKeys.VENDOR_REJECTED, e); }

  @RabbitSubscribe(on(EventKeys.BOOKING_REQUESTED)) async bookingRequested(e: BookingEventPayload) { this.consumed(EventKeys.BOOKING_REQUESTED); await this.notifications.onBooking(EventKeys.BOOKING_REQUESTED, e); }
  @RabbitSubscribe(on(EventKeys.BOOKING_ACCEPTED)) async bookingAccepted(e: BookingEventPayload) { this.consumed(EventKeys.BOOKING_ACCEPTED); await this.notifications.onBooking(EventKeys.BOOKING_ACCEPTED, e); }
  @RabbitSubscribe(on(EventKeys.BOOKING_DECLINED)) async bookingDeclined(e: BookingEventPayload) { this.consumed(EventKeys.BOOKING_DECLINED); await this.notifications.onBooking(EventKeys.BOOKING_DECLINED, e); }
  @RabbitSubscribe(on(EventKeys.BOOKING_CANCELLED)) async bookingCancelled(e: BookingEventPayload) { this.consumed(EventKeys.BOOKING_CANCELLED); await this.notifications.onBooking(EventKeys.BOOKING_CANCELLED, e); }
  @RabbitSubscribe(on(EventKeys.EVENT_UPDATED)) async eventUpdated(e: EventUpdatedEvent) { this.consumed(EventKeys.EVENT_UPDATED); await this.notifications.onEventUpdated(e); }

  @RabbitSubscribe(on(EventKeys.PAYMENT_COMPLETED)) async paymentCompleted(e: PaymentEvent) { this.consumed(EventKeys.PAYMENT_COMPLETED); await this.notifications.onPayment(EventKeys.PAYMENT_COMPLETED, e); }
  @RabbitSubscribe(on(EventKeys.PAYMENT_FAILED)) async paymentFailed(e: PaymentEvent) { this.consumed(EventKeys.PAYMENT_FAILED); await this.notifications.onPayment(EventKeys.PAYMENT_FAILED, e); }
  @RabbitSubscribe(on(EventKeys.PAYMENT_REFUNDED)) async paymentRefunded(e: PaymentEvent) { this.consumed(EventKeys.PAYMENT_REFUNDED); await this.notifications.onPayment(EventKeys.PAYMENT_REFUNDED, e); }

  @RabbitSubscribe(on(EventKeys.GUEST_INVITED)) async guestInvited(e: GuestInvitedEvent) { this.consumed(EventKeys.GUEST_INVITED); await this.notifications.onGuestInvited(e); }
  @RabbitSubscribe(on(EventKeys.GUEST_REMINDER_REQUESTED)) async guestReminder(e: GuestReminderRequestedEvent) { this.consumed(EventKeys.GUEST_REMINDER_REQUESTED); await this.notifications.onGuestReminder(e); }
  @RabbitSubscribe(on(EventKeys.GUEST_RSVP_RECEIVED)) async guestRsvp(e: GuestRsvpReceivedEvent) { this.consumed(EventKeys.GUEST_RSVP_RECEIVED); await this.notifications.onGuestRsvp(e); }
}
