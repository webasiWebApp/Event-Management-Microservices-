import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { DECIMAL } from '../common/decimal';
import { EventEntity } from '../events/event.entity';

export enum BookingStatus { PENDING = 'PENDING', ACCEPTED = 'ACCEPTED', DECLINED = 'DECLINED', CANCELLED = 'CANCELLED' }
export const ACTIVE_STATUSES = [BookingStatus.PENDING, BookingStatus.ACCEPTED];

@Entity('bookings')
// One live booking per package per event, enforced by the database so double clicks cannot race.
@Index(['eventId', 'packageId'], { unique: true, where: `status IN ('PENDING', 'ACCEPTED')` })
export class Booking {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column('uuid') eventId: string;
  @ManyToOne(() => EventEntity, (event) => event.bookings, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'eventId' }) event: EventEntity;
  @Column('uuid') clientId: string;
  @Index() @Column('uuid') vendorId: string;
  @Column('uuid') packageId: string;
  @Column(DECIMAL) price: number;
  @Column({ type: 'enum', enum: BookingStatus, default: BookingStatus.PENDING }) status: BookingStatus;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}
