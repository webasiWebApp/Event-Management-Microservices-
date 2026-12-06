import { BadRequestException, Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { EventKeys, GuestInvitedEvent, GuestRsvpReceivedEvent } from '../common/events';
import { MessagingService } from '../messaging/messaging.service';
import { ContactDto, CreateGuestDto, HeadcountDto, RemindResultDto, UpdateGuestDto } from './guest.dto';
import { Guest } from './guest.entity';
import { RsvpDto } from './invite.dto';
import { RsvpStatus } from './rsvp-status.enum';

// shortcut: nothing checks that the caller owns the event; ask booking-service before real use.
@Injectable()
export class GuestsService {
  // Log ids and counts only: never tokens, names or contact details.
  private readonly logger = new Logger(GuestsService.name);

  constructor(
    @InjectRepository(Guest) private readonly guests: Repository<Guest>,
    private readonly config: ConfigService,
    private readonly publisher: MessagingService,
  ) {}

  // save() of an array is one transaction, so either all guests are added or none.
  async add(eventId: string, guests: CreateGuestDto[]) {
    const saved = await this.guests.save(this.guests.create(guests.map((guest) => ({ ...guest, eventId }))));
    this.logger.log(`Created ${saved.length} guest(s) for event ${eventId}`);
    const invited = saved.map((guest) => this.withLink(guest));
    // In parallel: 200 guests must not wait one publish timeout each when RabbitMQ is down.
    await Promise.all(invited.map(({ id, name, email, phone, inviteLink }) =>
      this.publisher.publish(EventKeys.GUEST_INVITED, { guestId: id, eventId, name, email, phone, inviteLink } satisfies GuestInvitedEvent),
    ));
    return invited;
  }

  async list(eventId: string) {
    // id breaks ties: guests added in one request share a createdAt.
    const guests = await this.guests.find({ where: { eventId }, order: { createdAt: 'ASC', id: 'ASC' } });
    return guests.map((guest) => this.withLink(guest));
  }

  async headcount(eventId: string): Promise<HeadcountDto> {
    const rows = await this.guests
      .createQueryBuilder('guest')
      .select('guest.rsvpStatus', 'status')
      .addSelect('COUNT(*)', 'count')
      .addSelect('SUM(guest.partySize)', 'size')
      .where('guest.eventId = :eventId', { eventId })
      .groupBy('guest.rsvpStatus')
      .getRawMany<{ status: RsvpStatus; count: string; size: string }>();
    // Statuses with no guests have no row; Postgres returns counts and sums as strings.
    const row = (status: RsvpStatus) => rows.find((r) => r.status === status);
    const count = (status: RsvpStatus) => Number(row(status)?.count ?? 0);
    return {
      eventId,
      totalInvited: rows.reduce((total, r) => total + Number(r.count), 0),
      pending: count(RsvpStatus.PENDING),
      yes: count(RsvpStatus.YES),
      no: count(RsvpStatus.NO),
      maybe: count(RsvpStatus.MAYBE),
      confirmedAttendees: Number(row(RsvpStatus.YES)?.size ?? 0),
    };
  }

  async remind(eventId: string): Promise<RemindResultDto> {
    const pending = (await this.list(eventId)).filter((guest) => guest.rsvpStatus === RsvpStatus.PENDING);
    if (!pending.length) return { reminded: 0, message: 'No pending guests' };
    const queued = await this.publisher.publish(EventKeys.GUEST_REMINDER_REQUESTED, {
      eventId,
      guests: pending.map(({ id, name, email, phone, inviteLink }) => ({ guestId: id, name, email, phone, inviteLink })),
    });
    if (!queued) throw new ServiceUnavailableException('Could not queue the message, try again later');
    this.logger.log(`Reminder sent for ${pending.length} guest(s) of event ${eventId}`);
    return { reminded: pending.length };
  }

  // Everyone who has not declined.
  async contacts(eventId: string): Promise<ContactDto[]> {
    const guests = await this.guests.find({
      where: { eventId, rsvpStatus: In([RsvpStatus.PENDING, RsvpStatus.YES, RsvpStatus.MAYBE]) },
      order: { createdAt: 'ASC', id: 'ASC' },
    });
    return guests.map(({ id, name, email, phone, rsvpStatus }) => ({ guestId: id, name, email, phone, rsvpStatus }));
  }

  async update(id: string, changes: UpdateGuestDto) {
    const guest = await this.guests.findOneBy({ id });
    if (!guest) throw new NotFoundException(`Guest ${id} not found`);
    Object.assign(guest, changes);
    if (!guest.email && !guest.phone) throw new BadRequestException('email or phone is required');
    return this.withLink(await this.guests.save(guest));
  }

  async findByToken(inviteToken: string) {
    const guest = await this.guests.findOneBy({ inviteToken });
    if (!guest) throw new NotFoundException('Invitation not found');
    return guest;
  }

  // A reply replaces the previous one, so omitted fields go back to their defaults.
  async rsvp(inviteToken: string, { rsvpStatus, partySize, mealPreference }: RsvpDto) {
    const guest = await this.findByToken(inviteToken);
    Object.assign(guest, {
      rsvpStatus,
      partySize: rsvpStatus === RsvpStatus.NO ? 0 : partySize ?? 1,
      mealPreference: mealPreference ?? null,
      respondedAt: new Date(),
    });
    const saved = await this.guests.save(guest);
    this.logger.log(`RSVP ${rsvpStatus} received from guest ${saved.id} for event ${saved.eventId}`);
    await this.publisher.publish(EventKeys.GUEST_RSVP_RECEIVED, {
      guestId: saved.id, eventId: saved.eventId, name: saved.name, rsvpStatus, partySize: saved.partySize,
    } satisfies GuestRsvpReceivedEvent);
    return saved;
  }

  async remove(id: string) {
    const { affected } = await this.guests.delete(id);
    if (!affected) throw new NotFoundException(`Guest ${id} not found`);
  }

  private withLink(guest: Guest) {
    const base = this.config.get<string>('PUBLIC_BASE_URL') || 'http://localhost:3000';
    return { ...guest, inviteLink: `${base.replace(/\/+$/, '')}/api/invite/${guest.inviteToken}` };
  }
}
