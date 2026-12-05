import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BookingConsumers } from '../messaging/booking-consumers';
import { EventPublisherService } from '../messaging/event-publisher.service';
import { Payment } from './entities/payment.entity';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
@Module({ imports: [TypeOrmModule.forFeature([Payment])], controllers: [PaymentsController], providers: [PaymentsService, EventPublisherService, BookingConsumers] })
export class PaymentsModule {}
