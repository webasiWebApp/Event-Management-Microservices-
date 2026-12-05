import { ConflictException, ForbiddenException } from '@nestjs/common';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { RefundDto } from '../src/payments/dto/refund.dto';
import { ROUTING_KEYS } from '../src/common/events';
import { PaymentStatus } from '../src/payments/entities/payment.entity';
import { PaymentsService } from '../src/payments/payments.service';

const client = { id: 'client-1', role: 'CLIENT' as const };
const booking = { bookingId: 'booking-1', eventId: 'event-1', vendorId: 'vendor-1', clientId: 'client-1', packageId: 'package-1', price: '25000.00', date: '2027-03-15' };
const payment = (status: PaymentStatus) => ({ id: 'payment-1', bookingId: 'booking-1', clientId: 'client-1', vendorId: 'vendor-1', amount: 25000, currency: 'LKR', status });

describe('PaymentsService', () => {
  let service: PaymentsService;
  let repo: any;
  let publisher: any;

  beforeEach(() => {
    repo = { findOneBy: jest.fn(), find: jest.fn(), create: jest.fn((x) => x), save: jest.fn(async (x) => x), update: jest.fn().mockResolvedValue({ affected: 1 }) };
    publisher = { publish: jest.fn().mockResolvedValue(undefined) };
    service = new PaymentsService(repo, publisher);
  });

  it('creates a pending payment from booking.accepted using the booking price', async () => {
    repo.findOneBy.mockResolvedValue(null);
    const result = await service.createFromBooking(booking);
    expect(result).toEqual(expect.objectContaining({ bookingId: 'booking-1', clientId: 'client-1', amount: 25000, currency: 'LKR' }));
  });

  it('ignores a redelivered booking.accepted event', async () => {
    repo.findOneBy.mockResolvedValue(payment(PaymentStatus.PENDING));
    await service.createFromBooking(booking);
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('completes a pending payment and publishes payment.completed', async () => {
    repo.findOneBy.mockResolvedValue(payment(PaymentStatus.PENDING));
    const result = await service.pay('payment-1', client, {});
    expect(result.status).toBe(PaymentStatus.COMPLETED);
    expect(publisher.publish).toHaveBeenCalledWith(ROUTING_KEYS.PAYMENT_COMPLETED, {
      paymentId: 'payment-1', bookingId: 'booking-1', clientId: 'client-1', vendorId: 'vendor-1', amount: 25000, currency: 'LKR',
    });
  });

  it('marks a simulated failure as FAILED and publishes payment.failed', async () => {
    repo.findOneBy.mockResolvedValue(payment(PaymentStatus.PENDING));
    const result = await service.pay('payment-1', client, { simulateFailure: true });
    expect(result.status).toBe(PaymentStatus.FAILED);
    expect(publisher.publish).toHaveBeenCalledWith(ROUTING_KEYS.PAYMENT_FAILED, expect.objectContaining({ reason: expect.any(String) }));
  });

  it('allows retrying a failed payment', async () => {
    repo.findOneBy.mockResolvedValue(payment(PaymentStatus.FAILED));
    expect((await service.pay('payment-1', client, {})).status).toBe(PaymentStatus.COMPLETED);
  });

  it('refuses to pay a completed payment', async () => {
    repo.findOneBy.mockResolvedValue(payment(PaymentStatus.COMPLETED));
    repo.update.mockResolvedValue({ affected: 0 });
    await expect(service.pay('payment-1', client, {})).rejects.toBeInstanceOf(ConflictException);
    expect(publisher.publish).not.toHaveBeenCalled();
  });

  it("refuses to pay another client's payment", async () => {
    repo.findOneBy.mockResolvedValue(payment(PaymentStatus.PENDING));
    await expect(service.pay('payment-1', { id: 'client-2', role: 'CLIENT' }, {})).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('refunds only completed payments and publishes payment.refunded', async () => {
    repo.findOneBy.mockResolvedValue(payment(PaymentStatus.COMPLETED));
    const result = await service.refund('payment-1', { reason: 'Vendor unavailable' });
    expect(result.status).toBe(PaymentStatus.REFUNDED);
    expect(publisher.publish).toHaveBeenCalledWith(ROUTING_KEYS.PAYMENT_REFUNDED, expect.objectContaining({ reason: 'Vendor unavailable' }));

    repo.findOneBy.mockResolvedValue(payment(PaymentStatus.PENDING));
    repo.update.mockResolvedValue({ affected: 0 });
    await expect(service.refund('payment-1', { reason: 'x' })).rejects.toBeInstanceOf(ConflictException);
  });

  it('cancels a pending payment when the booking is cancelled', async () => {
    repo.findOneBy.mockResolvedValue(payment(PaymentStatus.PENDING));
    expect((await service.handleBookingCancelled(booking)).status).toBe(PaymentStatus.CANCELLED);
    expect(publisher.publish).not.toHaveBeenCalled();
  });

  it('refunds a completed payment when the booking is cancelled', async () => {
    repo.findOneBy.mockResolvedValue(payment(PaymentStatus.COMPLETED));
    expect((await service.handleBookingCancelled(booking)).status).toBe(PaymentStatus.REFUNDED);
    expect(publisher.publish).toHaveBeenCalledWith(ROUTING_KEYS.PAYMENT_REFUNDED, expect.objectContaining({ reason: 'Booking cancelled' }));
  });

  it('only lets one of two concurrent pay requests complete the payment', async () => {
    repo.findOneBy.mockImplementation(async () => payment(PaymentStatus.PENDING));
    repo.update.mockResolvedValueOnce({ affected: 1 }).mockResolvedValueOnce({ affected: 0 });
    const results = await Promise.allSettled([service.pay('payment-1', client, {}), service.pay('payment-1', client, {})]);
    expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(publisher.publish).toHaveBeenCalledTimes(1);
    expect(repo.update).toHaveBeenCalledWith({ id: 'payment-1', status: expect.anything() }, expect.objectContaining({ status: PaymentStatus.COMPLETED }));
  });

  it('records a cancellation that arrives before the acceptance, so the acceptance is ignored', async () => {
    repo.findOneBy.mockResolvedValueOnce(null);
    expect((await service.handleBookingCancelled(booking)).status).toBe(PaymentStatus.CANCELLED);
    repo.findOneBy.mockResolvedValueOnce({ ...payment(PaymentStatus.CANCELLED) });
    await service.createFromBooking(booking);
    expect(repo.save).toHaveBeenCalledTimes(1);
  });

  it('lists only the calling client\'s payments, but all for admins', async () => {
    await service.findAll(client, { status: PaymentStatus.COMPLETED });
    expect(repo.find).toHaveBeenLastCalledWith(expect.objectContaining({ where: { status: PaymentStatus.COMPLETED, clientId: 'client-1' } }));
    await service.findAll({ id: 'admin-1', role: 'ADMIN' }, {});
    expect(repo.find).toHaveBeenLastCalledWith(expect.objectContaining({ where: {} }));
  });

  it('rejects a blank refund reason', async () => {
    expect(await validate(plainToInstance(RefundDto, { reason: '   ' }))).toHaveLength(1);
    expect(await validate(plainToInstance(RefundDto, { reason: 'Vendor unavailable' }))).toHaveLength(0);
  });
});
