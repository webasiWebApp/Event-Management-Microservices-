import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, PipeTransform, Post, ValidationPipe } from '@nestjs/common';
import { ApiBody, ApiExtraModels, ApiOperation, ApiResponse, ApiTags, getSchemaPath } from '@nestjs/swagger';
import { ApiUserHeaders } from '../common/api-user-headers.decorator';
import { Role, Roles } from '../common/auth';
import { ContactDto, CreateGuestDto, CreateGuestsDto, HeadcountDto, RemindResultDto, UpdateGuestDto } from './guest.dto';
import { GuestsService } from './guests.service';

// Accept { guests: [...] }, a bare list or one guest, then validate all the same way.
const asGuestList: PipeTransform = {
  transform: (body) => ({ guests: Array.isArray(body) ? body : body?.guests !== undefined ? body.guests : [body] }),
};

@ApiTags('guests')
@ApiExtraModels(CreateGuestDto, CreateGuestsDto)
@ApiUserHeaders()
@ApiResponse({ status: 401, description: 'Missing or invalid user headers' })
@ApiResponse({ status: 403, description: 'Role not allowed' })
@Controller('guests')
export class GuestsController {
  constructor(private readonly guests: GuestsService) {}

  @Post('events/:eventId')
  @Roles(Role.CLIENT, Role.PLANNER)
  @ApiOperation({ summary: 'Add one or many guests (max 200) to an event' })
  @ApiBody({ schema: { oneOf: [{ $ref: getSchemaPath(CreateGuestsDto) }, { type: 'array', items: { $ref: getSchemaPath(CreateGuestDto) } }, { $ref: getSchemaPath(CreateGuestDto) }] } })
  @ApiResponse({ status: 201, description: 'Created guests with inviteToken and inviteLink' })
  @ApiResponse({ status: 400, description: 'Validation failed; nothing was saved' })
  add(
    @Param('eventId', ParseUUIDPipe) eventId: string,
    // Typed unknown so the global pipe leaves the raw body alone.
    @Body(asGuestList, new ValidationPipe({ expectedType: CreateGuestsDto, whitelist: true, transform: true })) body: unknown,
  ) {
    return this.guests.add(eventId, (body as CreateGuestsDto).guests);
  }

  @Get('events/:eventId')
  @Roles(Role.CLIENT, Role.PLANNER, Role.ADMIN)
  @ApiOperation({ summary: 'List the guests of an event, oldest first' })
  @ApiResponse({ status: 200, description: 'Guests (empty list if there are none)' })
  @ApiResponse({ status: 400, description: 'The id is not a UUID' })
  list(@Param('eventId', ParseUUIDPipe) eventId: string) {
    return this.guests.list(eventId);
  }

  @Get('events/:eventId/headcount')
  @Roles(Role.CLIENT, Role.PLANNER, Role.ADMIN)
  @ApiOperation({ summary: 'RSVP counts and confirmed attendees for an event' })
  @ApiResponse({ status: 200, type: HeadcountDto, description: 'All zeros if the event has no guests' })
  @ApiResponse({ status: 400, description: 'eventId is not a UUID' })
  headcount(@Param('eventId', ParseUUIDPipe) eventId: string) {
    return this.guests.headcount(eventId);
  }

  @Post('events/:eventId/remind')
  @HttpCode(200)
  @Roles(Role.CLIENT, Role.PLANNER)
  @ApiOperation({ summary: 'Ask notification-service to remind guests who have not replied' })
  @ApiResponse({ status: 200, type: RemindResultDto })
  @ApiResponse({ status: 400, description: 'The id is not a UUID' })
  @ApiResponse({ status: 503, description: 'The reminder could not be queued' })
  remind(@Param('eventId', ParseUUIDPipe) eventId: string) {
    return this.guests.remind(eventId);
  }

  @Get('events/:eventId/contacts')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Contacts of guests who have not declined', description: 'internal: used by notification-service when event details change' })
  @ApiResponse({ status: 200, type: [ContactDto] })
  @ApiResponse({ status: 400, description: 'The id is not a UUID' })
  contacts(@Param('eventId', ParseUUIDPipe) eventId: string) {
    return this.guests.contacts(eventId);
  }

  @Patch(':guestId')
  @Roles(Role.CLIENT, Role.PLANNER)
  @ApiOperation({ summary: 'Update name, email or phone' })
  @ApiResponse({ status: 200, description: 'Updated guest' })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @ApiResponse({ status: 404, description: 'Guest not found' })
  update(@Param('guestId', ParseUUIDPipe) guestId: string, @Body() changes: UpdateGuestDto) {
    return this.guests.update(guestId, changes);
  }

  @Delete(':guestId')
  @HttpCode(204)
  @Roles(Role.CLIENT, Role.PLANNER)
  @ApiOperation({ summary: 'Delete a guest' })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 400, description: 'The id is not a UUID' })
  @ApiResponse({ status: 404, description: 'Guest not found' })
  remove(@Param('guestId', ParseUUIDPipe) guestId: string) {
    return this.guests.remove(guestId);
  }
}
