import { Injectable, Logger } from '@nestjs/common';
import { RabbitSubscribe } from '@golevelup/nestjs-rabbitmq';
import { BookingAcceptedEvent, BookingCancelledEvent, EVENT_EXCHANGE, ROUTING_KEYS } from '../common/events';
import { PaymentsService } from '../payments/payments.service';

@Injectable()
export class BookingConsumers {
  private readonly logger = new Logger(BookingConsumers.name);
  constructor(private readonly payments: PaymentsService) {}
  @RabbitSubscribe({ exchange: EVENT_EXCHANGE, routingKey: ROUTING_KEYS.BOOKING_ACCEPTED, queue: 'payment-service.booking-accepted', queueOptions: { durable: true } })
  async accepted(event: BookingAcceptedEvent) {
    this.logger.log(`Consumed ${ROUTING_KEYS.BOOKING_ACCEPTED} for booking ${event.bookingId}`);
    await this.payments.createFromBooking(event);
  }
  @RabbitSubscribe({ exchange: EVENT_EXCHANGE, routingKey: ROUTING_KEYS.BOOKING_CANCELLED, queue: 'payment-service.booking-cancelled', queueOptions: { durable: true } })
  async cancelled(event: BookingCancelledEvent) {
    this.logger.log(`Consumed ${ROUTING_KEYS.BOOKING_CANCELLED} for booking ${event.bookingId}`);
    await this.payments.handleBookingCancelled(event);
  }
}
