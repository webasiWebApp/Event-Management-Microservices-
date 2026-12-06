import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventListenerService } from '../consumers/event-listener.service';
import { MessagingModule } from '../messaging/messaging.module';
import { Notification } from './entities/notification.entity';
import { EventOwner, VendorOwner } from './entities/owner.entities';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
@Module({ imports: [MessagingModule, TypeOrmModule.forFeature([Notification, VendorOwner, EventOwner])], controllers: [NotificationsController], providers: [NotificationsService, EventListenerService] })
export class NotificationsModule {}
