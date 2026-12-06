import { Injectable, Logger } from '@nestjs/common';
import { RabbitSubscribe } from '@golevelup/nestjs-rabbitmq';
import { ConsumeMessage } from 'amqplib';
import { EVENTS_EXCHANGE } from '../common/events';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class EventListenerService {
  private readonly logger = new Logger(EventListenerService.name);

  constructor(private readonly notifications: NotificationsService) {}

  @RabbitSubscribe({
    exchange: EVENTS_EXCHANGE,
    routingKey: '#',                                   // everything
    queue: 'notification-service.all-events',
    queueOptions: { durable: true },
  })
  handle(payload: any, msg: ConsumeMessage): Promise<void> {
    // One at a time, in arrival order: a backlog handled in parallel races on the same rows.
    // shortcut: ordering holds for a single instance only.
    this.previous = this.previous.then(() => this.process(payload, msg));
    return this.previous;
  }

  private previous: Promise<void> = Promise.resolve();

  private async process(payload: any, msg: ConsumeMessage) {
    const key = msg.fields.routingKey;
    this.logger.log(`Consumed ${key}`);
    try {
      await this.notifications.createFromEvent(key, payload);
    } catch (err) {
      // shortcut: the message is acknowledged and lost; add a dead-letter queue when that matters
      this.logger.error(`Failed handling ${key}`, err as Error);
    }
  }
}
