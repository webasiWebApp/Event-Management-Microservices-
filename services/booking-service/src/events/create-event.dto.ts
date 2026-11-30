import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsNumber, IsString, Max, MaxLength, Min } from 'class-validator';
import { IsDateOnly } from '../common/validators';

export class CreateEventDto {
  @ApiProperty({ example: 'WEDDING' }) @IsString() @IsNotEmpty() @MaxLength(100) type: string;
  @ApiProperty({ example: '2027-03-15' }) @IsDateOnly() date: string;
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(200) location: string;
  @ApiProperty({ example: 150 }) @IsInt() @Min(1) @Max(100000) expectedGuests: number;
  @ApiProperty({ example: 500000 }) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(9999999999.99) budget: number;
}

// skipNullProperties: false so {"type": null} is a 400, not a database error.
export class UpdateEventDto extends PartialType(CreateEventDto, { skipNullProperties: false }) {}
