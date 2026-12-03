import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsEmail, IsNotEmpty, IsObject, IsOptional, IsString, MaxLength, ValidateIf, ValidateNested } from 'class-validator';
import { RsvpStatus } from './rsvp-status.enum';

export class CreateGuestDto {
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(200)
  name: string;

  // Checked when given, and required when there is no phone.
  @ApiPropertyOptional({ description: 'Required if phone is missing' })
  @ValidateIf((guest) => guest.email != null || !guest.phone)
  @IsEmail({}, { message: ({ value }) => (value == null ? 'email or phone is required' : 'email must be a valid email') })
  email?: string;

  @ApiPropertyOptional({ description: 'Required if email is missing' })
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(30)
  phone?: string;
}

export class CreateGuestsDto {
  @ApiProperty({ type: [CreateGuestDto] })
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(200) @IsObject({ each: true }) @ValidateNested({ each: true }) @Type(() => CreateGuestDto)
  guests: CreateGuestDto[];
}

export class HeadcountDto {
  @ApiProperty({ format: 'uuid' }) eventId: string;
  @ApiProperty({ description: 'Number of guest records' }) totalInvited: number;
  @ApiProperty() pending: number;
  @ApiProperty() yes: number;
  @ApiProperty() no: number;
  @ApiProperty() maybe: number;
  @ApiProperty({ description: 'Sum of partySize for guests who answered YES' }) confirmedAttendees: number;
}

export class RemindResultDto {
  @ApiProperty() reminded: number;
  @ApiPropertyOptional({ example: 'No pending guests' }) message?: string;
}

export class ContactDto {
  @ApiProperty({ format: 'uuid' }) guestId: string;
  @ApiProperty() name: string;
  @ApiProperty({ type: String, nullable: true }) email: string | null;
  @ApiProperty({ type: String, nullable: true }) phone: string | null;
  @ApiProperty({ enum: [RsvpStatus.PENDING, RsvpStatus.YES, RsvpStatus.MAYBE] }) rsvpStatus: RsvpStatus;
}

// null clears email or phone; the service keeps at least one of them.
export class UpdateGuestDto {
  @ApiPropertyOptional() @ValidateIf((_, value) => value !== undefined) @IsString() @IsNotEmpty() @MaxLength(200)
  name?: string;

  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsEmail()
  email?: string | null;

  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsString() @IsNotEmpty() @MaxLength(30)
  phone?: string | null;
}
