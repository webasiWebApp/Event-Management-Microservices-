import { AmqpConnection } from '@golevelup/nestjs-rabbitmq';
import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { EVENTS_EXCHANGE } from './event-names';

@Injectable()
export class EventPublisherService {
  private readonly logger = new Logger(EventPublisherService.name);

  constructor(private readonly amqp: AmqpConnection) {}

  /** Resolves only once the broker has the message; gives up after 5 seconds. */
  async publish(routingKey: string, payload: object): Promise<void> {
    try {
      await this.amqp.publish(EVENTS_EXCHANGE, routingKey, payload, { persistent: true, timeout: 5000 } as object);
    } catch (error: any) {
      this.logger.error(`Could not publish ${routingKey}: ${error.message}`);
      throw new ServiceUnavailableException('Could not queue the message, try again later');
    }
  }
}
