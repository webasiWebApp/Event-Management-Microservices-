import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { RsvpStatus } from './rsvp-status.enum';

const REPLIES = [RsvpStatus.YES, RsvpStatus.NO, RsvpStatus.MAYBE];

export class RsvpDto {
  @ApiProperty({ enum: REPLIES }) @IsIn(REPLIES)
  rsvpStatus: RsvpStatus;

  @ApiPropertyOptional({ minimum: 1, maximum: 10, default: 1, description: 'Stored as 0 when the reply is NO' })
  @IsOptional() @IsInt() @Min(1) @Max(10)
  partySize?: number;

  @ApiPropertyOptional({ maxLength: 100 }) @IsOptional() @IsString() @MaxLength(100)
  mealPreference?: string;
}

class EventDetailsDto {
  @ApiProperty() type: string;
  @ApiProperty({ example: '2027-03-15' }) date: string;
  @ApiProperty() location: string;
}

export class InviteDto {
  @ApiProperty() guestName: string;
  @ApiProperty({ enum: RsvpStatus }) rsvpStatus: RsvpStatus;
  @ApiProperty() partySize: number;
  @ApiProperty({ type: String, nullable: true }) mealPreference: string | null;
  @ApiProperty({ type: EventDetailsDto, nullable: true }) eventDetails: EventDetailsDto | null;
  @ApiPropertyOptional({ description: 'Present only when eventDetails is null' }) message?: string;
}
