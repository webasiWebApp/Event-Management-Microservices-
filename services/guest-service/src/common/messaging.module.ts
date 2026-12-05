import { RabbitMQModule } from '@golevelup/nestjs-rabbitmq';
import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EVENTS_EXCHANGE } from './event-names';
import { EventPublisherService } from './event-publisher.service';

@Global()
@Module({
  imports: [
    RabbitMQModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get('RABBITMQ_URL', 'amqp://guest:guest@localhost:5672'),
        exchanges: [{ name: EVENTS_EXCHANGE, type: 'topic', options: { durable: true } }],
        // Start even if RabbitMQ is down; it reconnects on its own.
        connectionInitOptions: { wait: false },
      }),
    }),
  ],
  providers: [EventPublisherService],
  exports: [EventPublisherService],
})
export class MessagingModule {}
