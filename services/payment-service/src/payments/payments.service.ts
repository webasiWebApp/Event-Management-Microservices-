import { ConflictException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { RequestUser } from '../common/auth';
import { BookingEventPayload, EventKeys } from '../common/events';
import { MessagingService } from '../messaging/messaging.service';
import { PayDto } from './dto/pay.dto';
import { PaymentQueryDto } from './dto/payment-query.dto';
import { RefundDto } from './dto/refund.dto';
import { Payment, PaymentStatus, PaymentType } from './entities/payment.entity';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  constructor(@InjectRepository(Payment) private readonly payments: Repository<Payment>, private readonly events: MessagingService) {}

  // 30% deposit now, the rest as the balance.
  async createForBooking(event: BookingEventPayload) {
    const existing = await this.payments.findOneBy({ bookingId: event.bookingId });
    if (existing) return;
    await this.payments.save(this.split(event));
  }

  findAll(user: RequestUser, query: PaymentQueryDto) {
    const where: Partial<Payment> = { ...query };
    if (user.role !== 'ADMIN') where.clientId = user.id;
    return this.payments.find({ where, order: { createdAt: 'DESC' } });
  }

  async findOne(id: string, user: RequestUser) {
    const payment = await this.payments.findOneBy({ id });
    if (!payment) throw new NotFoundException('Payment not found');
    if (user.role !== 'ADMIN' && payment.clientId !== user.id) throw new ForbiddenException('You do not own this payment');
    return payment;
  }

  async pay(id: string, user: RequestUser, dto: PayDto) {
    const payment = await this.findOne(id, user);
    // Mock gateway: no card data is collected; the client chooses the outcome.
    if (dto.simulateFailure) {
      const saved = await this.transition(payment, [PaymentStatus.PENDING, PaymentStatus.FAILED], { status: PaymentStatus.FAILED, failureReason: 'Mock gateway declined the payment' });
      await this.events.publish(EventKeys.PAYMENT_FAILED, { ...this.payload(saved), reason: saved.failureReason });
      return saved;
    }
    const saved = await this.transition(payment, [PaymentStatus.PENDING, PaymentStatus.FAILED], { status: PaymentStatus.COMPLETED, failureReason: null, paidAt: new Date() });
    await this.events.publish(EventKeys.PAYMENT_COMPLETED, this.payload(saved));
    return saved;
  }

  async refund(id: string, dto: RefundDto) {
    const payment = await this.payments.findOneBy({ id });
    if (!payment) throw new NotFoundException('Payment not found');
    return this.refundPayment(payment, dto.reason.trim());
  }

  async refundForBooking(event: BookingEventPayload) {
    const payments = await this.payments.findBy({ bookingId: event.bookingId });
    // A cancel can be handled before its accept has saved: record it so that accept becomes a no-op.
    if (!payments.length) {
      await this.payments.save(this.split(event, PaymentStatus.CANCELLED));
      return;
    }
    for (const payment of payments) {
      if (payment.status === PaymentStatus.COMPLETED) await this.refundPayment(payment, 'Booking cancelled');
      else if ([PaymentStatus.PENDING, PaymentStatus.FAILED].includes(payment.status)) await this.transition(payment, [PaymentStatus.PENDING, PaymentStatus.FAILED], { status: PaymentStatus.CANCELLED });
    }
  }

  private split({ bookingId, eventId, clientId, vendorId, packageId, price }: BookingEventPayload, status = PaymentStatus.PENDING) {
    if (typeof price !== 'number' || !Number.isFinite(price)) throw new Error(`Booking ${bookingId} has no price`);
    const deposit = Math.round(price * 30) / 100;
    const balance = Math.round((price - deposit) * 100) / 100;
    const shared = { bookingId, eventId, clientId, vendorId, packageId, currency: 'LKR', status };
    return [
      this.payments.create({ ...shared, type: PaymentType.DEPOSIT, amount: deposit }),
      this.payments.create({ ...shared, type: PaymentType.BALANCE, amount: balance }),
    ];
  }

  private async refundPayment(payment: Payment, reason: string) {
    const saved = await this.transition(payment, [PaymentStatus.COMPLETED], { status: PaymentStatus.REFUNDED, refundReason: reason, refundedAt: new Date() });
    await this.events.publish(EventKeys.PAYMENT_REFUNDED, { ...this.payload(saved), reason });
    return saved;
  }

  // One guarded UPDATE, so two concurrent requests cannot both move the same payment.
  private async transition(payment: Payment, from: PaymentStatus[], changes: Partial<Payment>) {
    const result = await this.payments.update({ id: payment.id, status: In(from) }, changes);
    if (result.affected !== 1) throw new ConflictException(`Cannot change a ${payment.status} payment to ${changes.status}`);
    return Object.assign(payment, changes);
  }

  private payload(p: Payment) {
    return { paymentId: p.id, bookingId: p.bookingId, clientId: p.clientId, vendorId: p.vendorId, amount: p.amount, currency: p.currency };
  }
}
