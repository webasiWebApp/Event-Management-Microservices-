import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventConsumers } from '../messaging/event-consumers';
import { Notification } from './entities/notification.entity';
import { EventOwner, VendorOwner } from './entities/owner.entities';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
@Module({ imports: [TypeOrmModule.forFeature([Notification, VendorOwner, EventOwner])], controllers: [NotificationsController], providers: [NotificationsService, EventConsumers] })
export class NotificationsModule {}
