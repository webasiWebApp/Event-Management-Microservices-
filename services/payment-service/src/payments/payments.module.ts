import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BookingEventsListener } from '../messaging/booking-events.listener';
import { MessagingModule } from '../messaging/messaging.module';
import { Payment } from './entities/payment.entity';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
@Module({ imports: [MessagingModule, TypeOrmModule.forFeature([Payment])], controllers: [PaymentsController], providers: [PaymentsService, BookingEventsListener] })
export class PaymentsModule {}
