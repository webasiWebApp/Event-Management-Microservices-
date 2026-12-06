import { Injectable, Logger } from '@nestjs/common';
import { RabbitSubscribe } from '@golevelup/nestjs-rabbitmq';
import { BookingEventPayload, EVENTS_EXCHANGE, EventKeys } from '../common/events';
import { VendorsService } from '../vendors/vendors.service';

@Injectable()
export class BookingConsumers {
  private readonly logger = new Logger(BookingConsumers.name);
  constructor(private readonly vendors: VendorsService) {}
  @RabbitSubscribe({ exchange: EVENTS_EXCHANGE, routingKey: EventKeys.BOOKING_ACCEPTED, queue: 'vendor-service.booking-accepted', queueOptions: { durable: true } })
  async accepted(event: BookingEventPayload) {
    this.logger.log(`Consumed ${EventKeys.BOOKING_ACCEPTED} for booking ${event.bookingId}`);
    await this.vendors.setAvailability(event.vendorId, event.bookingDate, 'BLOCKED');
  }
  @RabbitSubscribe({ exchange: EVENTS_EXCHANGE, routingKey: EventKeys.BOOKING_CANCELLED, queue: 'vendor-service.booking-cancelled', queueOptions: { durable: true } })
  async cancelled(event: BookingEventPayload) {
    this.logger.log(`Consumed ${EventKeys.BOOKING_CANCELLED} for booking ${event.bookingId}`);
    await this.vendors.setAvailability(event.vendorId, event.bookingDate, 'AVAILABLE');
  }
}
