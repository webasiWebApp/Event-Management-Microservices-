import { ConflictException, ForbiddenException, Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { RequestUser } from '../common/auth';
import { EventPublisherService } from '../common/event-publisher.service';
import { ROUTING_KEYS } from '../common/events';
import { EventsService } from '../events/events.service';
import { ACTIVE_STATUSES, Booking, BookingStatus } from './booking.entity';

@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

  constructor(
    @InjectRepository(Booking) private readonly bookings: Repository<Booking>,
    private readonly events: EventsService,
    private readonly config: ConfigService,
    private readonly publisher: EventPublisherService,
  ) {}

  async create(eventId: string, user: RequestUser, packageId: string) {
    const event = await this.events.findOwned(eventId, user.id);
    const item = await this.fromVendorService(`/vendors/packages/${packageId}`, user, 'Package not found');
    if (item.vendorStatus !== 'APPROVED') throw new ConflictException('Vendor is not approved for bookings');
    let booking: Booking;
    try {
      booking = await this.bookings.save(this.bookings.create({ eventId, clientId: user.id, vendorId: item.vendorId, packageId, price: item.price }));
    } catch (error: any) {
      if (error?.code === '23505') throw new ConflictException('This package is already booked for this event');
      throw error;
    }
    this.publish(ROUTING_KEYS.BOOKING_REQUESTED, booking, event.date);
    return booking;
  }

  async findForVendor(vendorId: string, user: RequestUser) {
    await this.assertOwnsVendor(vendorId, user);
    const bookings = await this.bookings.find({ where: { vendorId }, relations: { event: true }, order: { createdAt: 'DESC' } });
    // Vendors need the event details, not the client's budget.
    return bookings.map(({ event: { budget, ...event }, ...booking }) => ({ ...booking, event }));
  }

  accept(id: string, user: RequestUser) {
    return this.answer(id, user, BookingStatus.ACCEPTED, ROUTING_KEYS.BOOKING_ACCEPTED);
  }

  decline(id: string, user: RequestUser) {
    return this.answer(id, user, BookingStatus.DECLINED, ROUTING_KEYS.BOOKING_DECLINED);
  }

  async cancel(id: string, user: RequestUser) {
    const booking = await this.find(id);
    if (booking.clientId !== user.id) throw new ForbiddenException('This is not your booking');
    return this.transition(id, ACTIVE_STATUSES, BookingStatus.CANCELLED, ROUTING_KEYS.BOOKING_CANCELLED);
  }

  private async answer(id: string, user: RequestUser, to: BookingStatus, routingKey: string) {
    const booking = await this.find(id);
    await this.assertOwnsVendor(booking.vendorId, user);
    return this.transition(id, [BookingStatus.PENDING], to, routingKey);
  }

  private async find(id: string) {
    const booking = await this.bookings.findOne({ where: { id }, relations: { event: true } });
    if (!booking) throw new NotFoundException('Booking not found');
    return booking;
  }

  private async transition(id: string, from: BookingStatus[], to: BookingStatus, routingKey: string) {
    // The status condition is part of the UPDATE, so a concurrent accept and decline cannot both win.
    const { affected } = await this.bookings.update({ id, status: In(from) }, { status: to });
    if (!affected) throw new ConflictException(`Booking cannot become ${to} from its current status`);
    const { event, ...booking } = await this.find(id);
    this.publish(routingKey, booking, event.date);
    return booking;
  }

  private async assertOwnsVendor(vendorId: string, user: RequestUser) {
    const vendor = await this.fromVendorService(`/vendors/${vendorId}`, user, 'Vendor not found');
    if (vendor.ownerUserId !== user.id) throw new ForbiddenException('You do not own this vendor');
  }

  private async fromVendorService(path: string, user: RequestUser, notFound: string): Promise<any> {
    const base = this.config.get('VENDOR_SERVICE_URL', 'http://localhost:3001');
    try {
      const response = await fetch(`${base}${path}`, {
        headers: { 'x-user-id': user.id, 'x-user-role': user.role },
        signal: AbortSignal.timeout(5000),
      });
      if (response.status === 404) throw new NotFoundException(notFound);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      this.logger.error(`Vendor service call ${path} failed: ${error}`);
      throw new ServiceUnavailableException('Vendor service is unavailable');
    }
  }

  private publish(routingKey: string, booking: Omit<Booking, 'event'>, date: string) {
    const { id: bookingId, eventId, vendorId, clientId, packageId, price } = booking;
    this.publisher.publish(routingKey, { bookingId, eventId, vendorId, clientId, packageId, price, date });
  }
}
