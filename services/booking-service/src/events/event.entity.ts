import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Booking } from '../bookings/booking.entity';
import { DECIMAL } from '../common/decimal';

@Entity('events')
export class EventEntity {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column('uuid') ownerUserId: string;
  @Column() type: string;
  @Column({ type: 'date' }) date: string;
  @Column() location: string;
  @Column('int') expectedGuests: number;
  @Column(DECIMAL) budget: number;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
  @OneToMany(() => Booking, (booking) => booking.event) bookings: Booking[];
}
