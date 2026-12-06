import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BookingConsumers } from '../messaging/booking-consumers';
import { MessagingModule } from '../messaging/messaging.module';
import { Payment } from './entities/payment.entity';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
@Module({ imports: [MessagingModule, TypeOrmModule.forFeature([Payment])], controllers: [PaymentsController], providers: [PaymentsService, BookingConsumers] })
export class PaymentsModule {}
