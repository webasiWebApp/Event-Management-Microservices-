import { AmqpConnection } from '@golevelup/nestjs-rabbitmq';
import { Injectable, Logger } from '@nestjs/common';
import { EVENT_EXCHANGE } from './events';

@Injectable()
export class EventPublisherService {
  private readonly logger = new Logger(EventPublisherService.name);
  constructor(private readonly amqp: AmqpConnection) {}

  // shortcut: fire-and-forget, a message is lost if RabbitMQ is down or we crash; add an outbox when that matters.
  publish(routingKey: string, payload: object) {
    Promise.resolve()
      .then(() => this.amqp.publish(EVENT_EXCHANGE, routingKey, payload))
      .catch((error) => this.logger.error(`Could not publish ${routingKey} ${JSON.stringify(payload)}: ${error}`));
  }
}
