import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, RequestUser, Roles } from '../common/auth';
import { PayDto } from './dto/pay.dto';
import { PaymentQueryDto } from './dto/payment-query.dto';
import { RefundDto } from './dto/refund.dto';
import { PaymentsService } from './payments.service';

@ApiTags('payments') @ApiHeader({ name: 'x-user-id', required: true }) @ApiHeader({ name: 'x-user-role', required: true, enum: ['CLIENT', 'VENDOR', 'PLANNER', 'ADMIN'] })
@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}
  @Get() @Roles('CLIENT', 'ADMIN') @ApiOperation({ summary: 'Clients see their own payments; admins see all' })
  list(@CurrentUser() user: RequestUser, @Query() query: PaymentQueryDto) { return this.payments.findAll(user, query); }
  @Get(':id') @Roles('CLIENT', 'ADMIN') get(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: RequestUser) { return this.payments.findOne(id, user); }
  @Post(':id/pay') @HttpCode(200) @Roles('CLIENT') @ApiOperation({ summary: 'Mock payment attempt' })
  pay(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: RequestUser, @Body() dto: PayDto) { return this.payments.pay(id, user, dto); }
  @Post(':id/refund') @HttpCode(200) @Roles('ADMIN') refund(@Param('id', ParseUUIDPipe) id: string, @Body() dto: RefundDto) { return this.payments.refund(id, dto); }
}
