import { Injectable, Logger } from '@nestjs/common';
import { RabbitSubscribe } from '@golevelup/nestjs-rabbitmq';
import { ConsumeMessage } from 'amqplib';
import { BookingEventPayload, EVENTS_EXCHANGE, EventKeys } from '../common/events';
import { PaymentsService } from '../payments/payments.service';

@Injectable()
export class BookingEventsListener {
  private readonly logger = new Logger(BookingEventsListener.name);

  constructor(private readonly payments: PaymentsService) {}

  @RabbitSubscribe({
    exchange: EVENTS_EXCHANGE,
    routingKey: [EventKeys.BOOKING_ACCEPTED, EventKeys.BOOKING_CANCELLED],
    queue: 'payment-service.booking-events',
    queueOptions: { durable: true },
  })
  handle(payload: BookingEventPayload, msg: ConsumeMessage): Promise<void> {
    // One at a time, in arrival order: a backlog handled in parallel races on the same rows.
    // shortcut: ordering holds for a single instance only.
    this.previous = this.previous.then(() => this.process(payload, msg));
    return this.previous;
  }

  private previous: Promise<void> = Promise.resolve();

  private async process(payload: BookingEventPayload, msg: ConsumeMessage) {
    const key = msg.fields.routingKey;
    this.logger.log(`Consumed ${key} for booking ${payload.bookingId}`);
    try {
      if (key === EventKeys.BOOKING_ACCEPTED) await this.payments.createForBooking(payload);
      else await this.payments.refundForBooking(payload);
    } catch (err) {
      // shortcut: the message is acknowledged and lost; add a dead-letter queue when that matters
      this.logger.error(`Failed handling ${key} for booking ${payload.bookingId}`, err as Error);
    }
  }
}
