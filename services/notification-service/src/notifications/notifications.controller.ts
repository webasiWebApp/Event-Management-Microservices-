import { Controller, Get, Param, ParseUUIDPipe, Patch } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, RequestUser } from '../common/auth';
import { NotificationsService } from './notifications.service';

@ApiTags('notifications') @ApiHeader({ name: 'x-user-id', required: true }) @ApiHeader({ name: 'x-user-role', required: true, enum: ['CLIENT', 'VENDOR', 'PLANNER', 'ADMIN'] })
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}
  @Get() @ApiOperation({ summary: "The caller's own notifications, newest first" }) list(@CurrentUser() user: RequestUser) { return this.notifications.findForUser(user.id); }
  @Patch(':id/read') markRead(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: RequestUser) { return this.notifications.markRead(id, user.id); }
}
