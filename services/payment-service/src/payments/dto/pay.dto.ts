import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';
export class PayDto {
  @ApiPropertyOptional({ description: 'Mock gateway: true makes this attempt fail' }) @IsOptional() @IsBoolean() simulateFailure?: boolean;
}
