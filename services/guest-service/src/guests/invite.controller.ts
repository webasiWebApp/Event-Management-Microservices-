import { Body, Controller, Get, HttpCode, NotFoundException, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BookingClientService } from '../booking-client/booking-client.service';
import { GuestsService } from './guests.service';
import { InviteDto, RsvpDto } from './invite.dto';

// Tokens are UUIDs, so anything else is simply an unknown invitation.
const Token = new ParseUUIDPipe({ exceptionFactory: () => new NotFoundException('Invitation not found') });

// No @Roles anywhere here: these routes are public and the token is the only credential.
@ApiTags('invite (public)')
@Controller('invite')
export class InviteController {
  constructor(private readonly guests: GuestsService, private readonly booking: BookingClientService) {}

  @Get(':token')
  @ApiOperation({ summary: 'View an invitation', description: 'Public: no headers needed.' })
  @ApiResponse({ status: 200, type: InviteDto })
  @ApiResponse({ status: 404, description: 'Invitation not found' })
  async view(@Param('token', Token) token: string): Promise<InviteDto> {
    const { name, rsvpStatus, partySize, mealPreference, eventId } = await this.guests.findByToken(token);
    const eventDetails = await this.booking.getEvent(eventId);
    return {
      guestName: name, rsvpStatus, partySize, mealPreference, eventDetails,
      ...(eventDetails ? {} : { message: 'Event details are temporarily unavailable' }),
    };
  }

  @Post(':token/rsvp')
  @HttpCode(200)
  @ApiOperation({ summary: 'Answer or change an answer', description: 'Public: no headers needed. Each reply replaces the last.' })
  @ApiResponse({ status: 200, description: 'Updated guest record' })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @ApiResponse({ status: 404, description: 'Invitation not found' })
  rsvp(@Param('token', Token) token: string, @Body() reply: RsvpDto) {
    return this.guests.rsvp(token, reply);
  }
}
