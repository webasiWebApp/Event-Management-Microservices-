import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateGuestDto, UpdateGuestDto } from './guest.dto';
import { Guest } from './guest.entity';

// shortcut: nothing checks that the caller owns the event; ask booking-service before real use.
@Injectable()
export class GuestsService {
  constructor(
    @InjectRepository(Guest) private readonly guests: Repository<Guest>,
    private readonly config: ConfigService,
  ) {}

  // save() of an array is one transaction, so either all guests are added or none.
  async add(eventId: string, guests: CreateGuestDto[]) {
    const saved = await this.guests.save(this.guests.create(guests.map((guest) => ({ ...guest, eventId }))));
    return saved.map((guest) => this.withLink(guest));
  }

  async list(eventId: string) {
    // id breaks ties: guests added in one request share a createdAt.
    const guests = await this.guests.find({ where: { eventId }, order: { createdAt: 'ASC', id: 'ASC' } });
    return guests.map((guest) => this.withLink(guest));
  }

  async update(id: string, changes: UpdateGuestDto) {
    const guest = await this.guests.findOneBy({ id });
    if (!guest) throw new NotFoundException(`Guest ${id} not found`);
    Object.assign(guest, changes);
    if (!guest.email && !guest.phone) throw new BadRequestException('email or phone is required');
    return this.withLink(await this.guests.save(guest));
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
