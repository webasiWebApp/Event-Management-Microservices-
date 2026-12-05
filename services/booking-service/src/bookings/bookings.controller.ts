import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentUser, RequestUser, Roles } from '../common/auth';
import { BookingQueryDto, CreateBookingDto } from './booking.dto';
import { BookingsService } from './bookings.service';

@ApiTags('bookings')
@Controller()
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Post('events/:id/bookings') @Roles('CLIENT', 'PLANNER')
  create(@Param('id', ParseUUIDPipe) eventId: string, @CurrentUser() user: RequestUser, @Body() dto: CreateBookingDto) { return this.bookings.create(eventId, user, dto.packageId); }

  @Get('bookings') @Roles('VENDOR')
  list(@Query() query: BookingQueryDto, @CurrentUser() user: RequestUser) { return this.bookings.findForVendor(query.vendorId, user); }

  @Patch('bookings/:id/accept') @Roles('VENDOR')
  accept(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: RequestUser) { return this.bookings.accept(id, user); }

  @Patch('bookings/:id/decline') @Roles('VENDOR')
  decline(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: RequestUser) { return this.bookings.decline(id, user); }

  @Patch('bookings/:id/cancel') @Roles('CLIENT')
  cancel(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: RequestUser) { return this.bookings.cancel(id, user); }
}
