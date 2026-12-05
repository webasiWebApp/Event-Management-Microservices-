import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HealthController } from './health/health.controller';
import { MessagingModule } from './messaging/messaging.module';
import { Notification } from './notifications/entities/notification.entity';
import { EventOwner, VendorOwner } from './notifications/entities/owner.entities';
import { NotificationsModule } from './notifications/notifications.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env.local', '.env'] }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get('DB_HOST', 'localhost'),
        port: Number(config.get('DB_PORT', 5432)),
        username: config.get('DB_USER', 'postgres'),
        password: config.get('DB_PASSWORD', 'postgres'),
        database: config.get('DB_NAME', 'notification_db'),
        entities: [Notification, VendorOwner, EventOwner],
        synchronize: true,
      }),
    }),
    MessagingModule,
    NotificationsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
