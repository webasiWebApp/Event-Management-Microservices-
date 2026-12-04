import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';
export class RefundDto {
  @ApiProperty() @IsString() @Matches(/\S/, { message: 'reason must not be blank' }) reason: string;
}
