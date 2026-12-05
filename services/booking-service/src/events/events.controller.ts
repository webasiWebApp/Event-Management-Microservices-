import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentUser, RequestUser, Roles } from '../common/auth';
import { CreateEventDto, UpdateEventDto } from './create-event.dto';
import { EventsService } from './events.service';

@ApiTags('events')
@Roles('CLIENT', 'PLANNER')
@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Post()
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateEventDto) { return this.events.create(user.id, dto); }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: RequestUser) { return this.events.findOwned(id, user.id); }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: RequestUser, @Body() dto: UpdateEventDto) { return this.events.update(id, user.id, dto); }
}
