import { Controller, Get } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Public } from '../common/auth';

@ApiExcludeController()
@Public()
@Controller('health')
export class HealthController {
  @Get()
  health() { return { status: 'ok' }; }
}
