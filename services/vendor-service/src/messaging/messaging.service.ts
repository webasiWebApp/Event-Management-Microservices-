import { Injectable, Logger } from '@nestjs/common';
import { AmqpConnection } from '@golevelup/nestjs-rabbitmq';
import { EVENTS_EXCHANGE } from '../common/events';

@Injectable()
export class MessagingService {
  private readonly logger = new Logger(MessagingService.name);

  constructor(private readonly amqp: AmqpConnection) {}

  // Never throws; returns false so a caller that depends on delivery can tell.
  async publish(routingKey: string, payload: object): Promise<boolean> {
    try {
      // timeout: without it a request hangs for as long as RabbitMQ is unreachable
      await this.amqp.publish(EVENTS_EXCHANGE, routingKey, payload, {
        persistent: true,
        timeout: 5000,
      } as object);
      this.logger.log(`Published ${routingKey}`);
      return true;
    } catch (err) {
      this.logger.error(`Failed to publish ${routingKey}`, err as Error);
      return false;
    }
  }
}
