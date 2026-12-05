import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('notifications')
export class Notification {
  @PrimaryGeneratedColumn('uuid') id: string;
  // Routing key of the event that caused it, e.g. booking.accepted.
  @Column() type: string;
  // Platform users get recipientUserId; guests are not users, so they get recipientContact (email or phone).
  @Index() @Column({ type: 'varchar', nullable: true }) recipientUserId: string | null;
  @Column({ type: 'varchar', nullable: true }) recipientContact: string | null;
  @Column('text') message: string;
  @Column({ default: false }) read: boolean;
  @CreateDateColumn() createdAt: Date;
}
