import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class CreateBookingDto {
  @ApiProperty() @IsUUID() packageId: string;
}

export class BookingQueryDto {
  @ApiProperty() @IsUUID() vendorId: string;
}
