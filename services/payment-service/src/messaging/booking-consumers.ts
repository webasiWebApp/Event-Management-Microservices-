import { Injectable, Logger } from '@nestjs/common';
import { RabbitSubscribe } from '@golevelup/nestjs-rabbitmq';
import { BookingEventPayload, EVENTS_EXCHANGE, EventKeys } from '../common/events';
import { PaymentsService } from '../payments/payments.service';

@Injectable()
export class BookingConsumers {
  private readonly logger = new Logger(BookingConsumers.name);
  constructor(private readonly payments: PaymentsService) {}
  @RabbitSubscribe({ exchange: EVENTS_EXCHANGE, routingKey: EventKeys.BOOKING_ACCEPTED, queue: 'payment-service.booking-accepted', queueOptions: { durable: true } })
  async accepted(event: BookingEventPayload) {
    this.logger.log(`Consumed ${EventKeys.BOOKING_ACCEPTED} for booking ${event.bookingId}`);
    await this.payments.createFromBooking(event);
  }
  @RabbitSubscribe({ exchange: EVENTS_EXCHANGE, routingKey: EventKeys.BOOKING_CANCELLED, queue: 'payment-service.booking-cancelled', queueOptions: { durable: true } })
  async cancelled(event: BookingEventPayload) {
    this.logger.log(`Consumed ${EventKeys.BOOKING_CANCELLED} for booking ${event.bookingId}`);
    await this.payments.handleBookingCancelled(event);
  }
}
