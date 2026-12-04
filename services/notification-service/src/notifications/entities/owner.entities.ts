import { Column, Entity, PrimaryColumn } from 'typeorm';

// Booking and guest events name a vendor or event, not the user who owns it. These tables, filled from
// events that do carry the owner, let the service find who to notify without calling other services.

@Entity('vendor_owners')
export class VendorOwner {
  @PrimaryColumn() vendorId: string;
  @Column() ownerUserId: string;
}

@Entity('event_owners')
export class EventOwner {
  @PrimaryColumn() eventId: string;
  @Column() clientId: string;
}
