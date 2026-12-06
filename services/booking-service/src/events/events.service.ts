import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ACTIVE_STATUSES } from '../bookings/booking.entity';
import { EventKeys, EventUpdatedEvent } from '../common/events';
import { MessagingService } from '../messaging/messaging.service';
import { CreateEventDto, UpdateEventDto } from './create-event.dto';
import { EventEntity } from './event.entity';

@Injectable()
export class EventsService {
  constructor(
    @InjectRepository(EventEntity) private readonly events: Repository<EventEntity>,
    private readonly messaging: MessagingService,
  ) {}

  create(ownerUserId: string, dto: CreateEventDto) {
    return this.events.save(this.events.create({ ...dto, ownerUserId }));
  }

  /** The event with its bookings, only for its owner. */
  async findOwned(id: string, ownerUserId: string) {
    const event = await this.events.findOne({ where: { id }, relations: { bookings: true } });
    if (!event) throw new NotFoundException('Event not found');
    if (event.ownerUserId !== ownerUserId) throw new ForbiddenException('You do not own this event');
    return event;
  }

  async update(id: string, ownerUserId: string, dto: UpdateEventDto) {
    const { bookings, ...event } = await this.findOwned(id, ownerUserId);
    // Vendors agreed to (and blocked) the old date.
    if (dto.date && dto.date !== event.date && bookings.some((b) => ACTIVE_STATUSES.includes(b.status))) {
      throw new ConflictException('Cancel pending and accepted bookings before changing the date');
    }
    await this.events.save({ ...event, ...dto });
    const updated = await this.findOwned(id, ownerUserId);
    // budget is left out: it is the client's private figure
    const { type, date, location, expectedGuests } = updated;
    await this.messaging.publish(EventKeys.EVENT_UPDATED, { eventId: id, clientId: ownerUserId, type, date, location, expectedGuests } satisfies EventUpdatedEvent);
    return updated;
  }
}
