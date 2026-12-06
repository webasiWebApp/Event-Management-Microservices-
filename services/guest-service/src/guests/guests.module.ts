import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BookingClientModule } from '../booking-client/booking-client.module';
import { MessagingModule } from '../messaging/messaging.module';
import { Guest } from './guest.entity';
import { GuestsController } from './guests.controller';
import { GuestsService } from './guests.service';
import { InviteController } from './invite.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Guest]), BookingClientModule, MessagingModule],
  controllers: [GuestsController, InviteController],
  providers: [GuestsService],
})
export class GuestsModule {}
