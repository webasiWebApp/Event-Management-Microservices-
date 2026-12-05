import { RabbitMQModule } from '@golevelup/nestjs-rabbitmq';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Booking } from './bookings/booking.entity';
import { BookingsController } from './bookings/bookings.controller';
import { BookingsService } from './bookings/bookings.service';
import { EventPublisherService } from './common/event-publisher.service';
import { EVENT_EXCHANGE } from './common/events';
import { EventEntity } from './events/event.entity';
import { EventsController } from './events/events.controller';
import { EventsService } from './events/events.service';
import { HealthController } from './health/health.controller';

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
        database: config.get('DB_NAME', 'booking_db'),
        entities: [EventEntity, Booking],
        // shortcut: auto schema sync, switch to migrations before production data exists
        synchronize: true,
      }),
    }),
    TypeOrmModule.forFeature([EventEntity, Booking]),
    RabbitMQModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get('RABBITMQ_URL', 'amqp://guest:guest@localhost:5672'),
        exchanges: [{ name: EVENT_EXCHANGE, type: 'topic', options: { durable: true } }],
        connectionInitOptions: { wait: false },
      }),
    }),
  ],
  controllers: [EventsController, BookingsController, HealthController],
  providers: [EventsService, BookingsService, EventPublisherService],
})
export class AppModule {}
