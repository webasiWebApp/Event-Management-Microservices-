import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsEmail, IsNotEmpty, IsObject, IsOptional, IsString, MaxLength, ValidateIf, ValidateNested } from 'class-validator';
import { RsvpStatus } from './rsvp-status.enum';

const ID = '3f2b8c1e-5a4d-4e7f-9b2a-1c6d8e0f4a11';
const EMAIL = 'amal@example.com';
const PHONE = '0771234567';

export class CreateGuestDto {
  @ApiProperty({ example: 'Amal Perera' }) @IsString() @IsNotEmpty() @MaxLength(200)
  name: string;

  // Checked when given, and required when there is no phone.
  @ApiPropertyOptional({ example: EMAIL, description: 'Required if phone is missing' })
  @ValidateIf((guest) => guest.email != null || !guest.phone)
  @IsEmail({}, { message: ({ value }) => (value == null ? 'email or phone is required' : 'email must be a valid email') })
  email?: string;

  @ApiPropertyOptional({ example: PHONE, description: 'Required if email is missing' })
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(30)
  phone?: string;
}

export class CreateGuestsDto {
  @ApiProperty({ type: [CreateGuestDto], example: [{ name: 'Amal Perera', phone: PHONE }] })
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(200) @IsObject({ each: true }) @ValidateNested({ each: true }) @Type(() => CreateGuestDto)
  guests: CreateGuestDto[];
}

export class HeadcountDto {
  @ApiProperty({ format: 'uuid', example: ID }) eventId: string;
  @ApiProperty({ example: 3, description: 'Number of guest records' }) totalInvited: number;
  @ApiProperty({ example: 1 }) pending: number;
  @ApiProperty({ example: 1 }) yes: number;
  @ApiProperty({ example: 1 }) no: number;
  @ApiProperty({ example: 0 }) maybe: number;
  @ApiProperty({ example: 3, description: 'Sum of partySize for guests who answered YES' }) confirmedAttendees: number;
}

export class RemindResultDto {
  @ApiProperty({ example: 1 }) reminded: number;
  @ApiPropertyOptional({ example: 'No pending guests' }) message?: string;
}

export class ContactDto {
  @ApiProperty({ format: 'uuid', example: ID }) guestId: string;
  @ApiProperty({ example: 'Amal Perera' }) name: string;
  @ApiProperty({ type: String, nullable: true, example: EMAIL }) email: string | null;
  @ApiProperty({ type: String, nullable: true, example: PHONE }) phone: string | null;
  @ApiProperty({ enum: [RsvpStatus.PENDING, RsvpStatus.YES, RsvpStatus.MAYBE], example: RsvpStatus.YES }) rsvpStatus: RsvpStatus;
}

// null clears email or phone; the service keeps at least one of them.
export class UpdateGuestDto {
  @ApiPropertyOptional({ example: 'Amal Perera' }) @ValidateIf((_, value) => value !== undefined) @IsString() @IsNotEmpty() @MaxLength(200)
  name?: string;

  @ApiPropertyOptional({ type: String, nullable: true, example: EMAIL }) @IsOptional() @IsEmail()
  email?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, example: PHONE }) @IsOptional() @IsString() @IsNotEmpty() @MaxLength(30)
  phone?: string | null;
}
