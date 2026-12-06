import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RabbitMQModule } from '@golevelup/nestjs-rabbitmq';
import { EVENTS_EXCHANGE } from '../common/events';
import { MessagingService } from './messaging.service';

@Module({
  imports: [
    RabbitMQModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('RABBITMQ_URL')!,
        exchanges: [
          { name: EVENTS_EXCHANGE, type: 'topic', options: { durable: true } },
        ],
        connectionInitOptions: { wait: true, timeout: 20000 },
      }),
    }),
  ],
  providers: [MessagingService],
  exports: [MessagingService, RabbitMQModule],
})
export class MessagingModule {}
