import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { BookingClientService } from './booking-client.service';

@Module({
  imports: [HttpModule],
  providers: [BookingClientService],
  exports: [BookingClientService],
})
export class BookingClientModule {}
