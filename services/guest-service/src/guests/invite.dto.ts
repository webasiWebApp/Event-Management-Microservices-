import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { RsvpStatus } from './rsvp-status.enum';

const REPLIES = [RsvpStatus.YES, RsvpStatus.NO, RsvpStatus.MAYBE];

export class RsvpDto {
  @ApiProperty({ enum: REPLIES, example: RsvpStatus.YES }) @IsIn(REPLIES)
  rsvpStatus: RsvpStatus;

  @ApiPropertyOptional({ minimum: 1, maximum: 10, default: 1, example: 3, description: 'Stored as 0 when the reply is NO' })
  @IsOptional() @IsInt() @Min(1) @Max(10)
  partySize?: number;

  @ApiPropertyOptional({ maxLength: 100, example: 'vegetarian' }) @IsOptional() @IsString() @MaxLength(100)
  mealPreference?: string;
}

class EventDetailsDto {
  @ApiProperty({ example: 'WEDDING' }) type: string;
  @ApiProperty({ example: '2027-03-15' }) date: string;
  @ApiProperty({ example: 'Colombo' }) location: string;
}

export class InviteDto {
  @ApiProperty({ example: 'Amal Perera' }) guestName: string;
  @ApiProperty({ enum: RsvpStatus, example: RsvpStatus.PENDING }) rsvpStatus: RsvpStatus;
  @ApiProperty({ example: 1 }) partySize: number;
  @ApiProperty({ type: String, nullable: true, example: 'vegetarian' }) mealPreference: string | null;
  @ApiProperty({ type: EventDetailsDto, nullable: true, example: { type: 'WEDDING', date: '2027-03-15', location: 'Colombo' } }) eventDetails: EventDetailsDto | null;
  @ApiPropertyOptional({ example: 'Event details are temporarily unavailable', description: 'Present only when eventDetails is null' }) message?: string;
}
