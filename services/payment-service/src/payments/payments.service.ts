import { ConflictException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { RequestUser } from '../common/auth';
import { BookingAcceptedEvent, BookingCancelledEvent, ROUTING_KEYS } from '../common/events';
import { EventPublisherService } from '../messaging/event-publisher.service';
import { PayDto } from './dto/pay.dto';
import { PaymentQueryDto } from './dto/payment-query.dto';
import { RefundDto } from './dto/refund.dto';
import { Payment, PaymentStatus } from './entities/payment.entity';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  constructor(@InjectRepository(Payment) private readonly payments: Repository<Payment>, private readonly events: EventPublisherService) {}

  async createFromBooking(event: BookingAcceptedEvent) {
    const existing = await this.payments.findOneBy({ bookingId: event.bookingId });
    if (existing) return existing;
    const { bookingId, eventId, clientId, vendorId, packageId, price } = event;
    return this.payments.save(this.payments.create({ bookingId, eventId, clientId, vendorId, packageId, amount: Number(price), currency: 'LKR' }));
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
      await this.events.publish(ROUTING_KEYS.PAYMENT_FAILED, { ...this.payload(saved), reason: saved.failureReason });
      return saved;
    }
    const saved = await this.transition(payment, [PaymentStatus.PENDING, PaymentStatus.FAILED], { status: PaymentStatus.COMPLETED, failureReason: null, paidAt: new Date() });
    await this.events.publish(ROUTING_KEYS.PAYMENT_COMPLETED, this.payload(saved));
    return saved;
  }

  async refund(id: string, dto: RefundDto) {
    const payment = await this.payments.findOneBy({ id });
    if (!payment) throw new NotFoundException('Payment not found');
    return this.refundPayment(payment, dto.reason.trim());
  }

  async handleBookingCancelled(event: BookingCancelledEvent) {
    const payment = await this.payments.findOneBy({ bookingId: event.bookingId });
    // Cancel can overtake accept (separate queues): record it so the later accept becomes a no-op.
    if (!payment) {
      const { bookingId, eventId, clientId, vendorId, packageId, price } = event;
      return this.payments.save(this.payments.create({ bookingId, eventId, clientId, vendorId, packageId, amount: Number(price), currency: 'LKR', status: PaymentStatus.CANCELLED }));
    }
    if (payment.status === PaymentStatus.COMPLETED) return this.refundPayment(payment, 'Booking cancelled');
    if ([PaymentStatus.PENDING, PaymentStatus.FAILED].includes(payment.status)) return this.transition(payment, [PaymentStatus.PENDING, PaymentStatus.FAILED], { status: PaymentStatus.CANCELLED });
    this.logger.log(`Booking ${event.bookingId} cancelled; payment already ${payment.status}`);
    return payment;
  }

  private async refundPayment(payment: Payment, reason: string) {
    const saved = await this.transition(payment, [PaymentStatus.COMPLETED], { status: PaymentStatus.REFUNDED, refundReason: reason, refundedAt: new Date() });
    await this.events.publish(ROUTING_KEYS.PAYMENT_REFUNDED, { ...this.payload(saved), reason });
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
