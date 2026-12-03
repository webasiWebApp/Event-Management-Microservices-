import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

export interface EventDetails { type: string; date: string; location: string; }

@Injectable()
export class BookingClientService {
  private readonly logger = new Logger(BookingClientService.name);

  constructor(private readonly http: HttpService, private readonly config: ConfigService) {}

  /** null when booking-service cannot give us the event, so an invite still loads. */
  async getEvent(eventId: string): Promise<EventDetails | null> {
    const base = this.config.get<string>('BOOKING_SERVICE_URL') || 'http://localhost:3002';
    try {
      const { data } = await firstValueFrom(
        this.http.get(`${base}/events/${eventId}`, { headers: { 'x-user-id': 'guest-service', 'x-user-role': 'ADMIN' }, timeout: 5000 }),
      );
      const { type, date, location } = data ?? {};
      if (!type || !date || !location) throw new Error('unexpected response');
      // Pick fields: the event also holds the client's budget and bookings, and this reaches the public.
      return { type, date, location };
    } catch (error: any) {
      this.logger.warn(`Could not read event ${eventId} from booking-service: ${error.message}`);
      return null;
    }
  }
}
