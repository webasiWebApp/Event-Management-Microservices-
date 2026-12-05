import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn, ValueTransformer } from 'typeorm';

export enum PaymentStatus { PENDING = 'PENDING', COMPLETED = 'COMPLETED', FAILED = 'FAILED', REFUNDED = 'REFUNDED', CANCELLED = 'CANCELLED' }

const decimalNumber: ValueTransformer = { to: (value: number) => value, from: (value: string | null) => value === null ? null : Number(value) };

@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn('uuid') id: string;
  // Unique so a redelivered booking.accepted event never creates a second payment.
  @Column({ unique: true }) bookingId: string;
  @Column() eventId: string;
  @Column() clientId: string;
  @Column() vendorId: string;
  @Column() packageId: string;
  @Column({ type: 'decimal', precision: 12, scale: 2, transformer: decimalNumber }) amount: number;
  @Column({ default: 'LKR' }) currency: string;
  @Column({ type: 'enum', enum: PaymentStatus, default: PaymentStatus.PENDING }) status: PaymentStatus;
  @Column({ type: 'text', nullable: true }) failureReason: string | null;
  @Column({ type: 'text', nullable: true }) refundReason: string | null;
  @Column({ type: 'timestamptz', nullable: true }) paidAt: Date | null;
  @Column({ type: 'timestamptz', nullable: true }) refundedAt: Date | null;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}
