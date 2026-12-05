import { randomUUID } from 'node:crypto';
import { BeforeInsert, Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import { RsvpStatus } from './rsvp-status.enum';

@Entity('guests')
export class Guest {
  @PrimaryGeneratedColumn('uuid') id: string;
  // Lives in booking-service's database, so no foreign key.
  @Column('uuid') eventId: string;
  @Column() name: string;
  @Column({ type: 'varchar', nullable: true }) email: string | null;
  @Column({ type: 'varchar', nullable: true }) phone: string | null;
  // Secret: whoever holds it can answer the invite.
  @Index({ unique: true }) @Column() inviteToken: string;
  @Column({ type: 'enum', enum: RsvpStatus, default: RsvpStatus.PENDING }) rsvpStatus: RsvpStatus;
  @Column({ type: 'int', default: 1 }) partySize: number;
  @Column({ type: 'varchar', nullable: true }) mealPreference: string | null;
  @Column({ type: 'timestamp', nullable: true }) respondedAt: Date | null;
  @CreateDateColumn() createdAt: Date;

  // Runs on save() of a repository.create()d guest, not on insert() of a plain object.
  @BeforeInsert()
  setInviteToken() {
    this.inviteToken = randomUUID();
  }
}
