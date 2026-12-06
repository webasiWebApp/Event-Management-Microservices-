// Shared event contract. This file is identical in every service: change all five copies together.
export const EVENTS_EXCHANGE = 'eventlink.events';

export const EventKeys = {
  VENDOR_APPROVED: 'vendor.approved',
  VENDOR_REJECTED: 'vendor.rejected',
  BOOKING_REQUESTED: 'booking.requested',
  BOOKING_ACCEPTED: 'booking.accepted',
  BOOKING_DECLINED: 'booking.declined',
  BOOKING_CANCELLED: 'booking.cancelled',
  EVENT_UPDATED: 'event.updated',
  PAYMENT_COMPLETED: 'payment.completed',
  PAYMENT_FAILED: 'payment.failed',
  PAYMENT_REFUNDED: 'payment.refunded',
  GUEST_INVITED: 'guest.invited',
  GUEST_RSVP_RECEIVED: 'guest.rsvp.received',
  GUEST_REMINDER_REQUESTED: 'guest.reminder.requested',
} as const;

// booking.requested, booking.accepted, booking.declined, booking.cancelled
export interface BookingEventPayload {
  bookingId: string;
  eventId: string;
  vendorId: string;
  clientId: string;
  bookingDate: string;   // 'YYYY-MM-DD'
  price?: number;
  packageId: string;     // payment-service stores it with the payment
}

// vendor.approved, vendor.rejected
export interface VendorApprovedEvent { vendorId: string; ownerUserId: string; businessName: string; note?: string; }
export type VendorRejectedEvent = VendorApprovedEvent;

// event.updated
export interface EventUpdatedEvent { eventId: string; clientId: string; type: string; date: string; location: string; expectedGuests: number; }

// payment.completed
export interface PaymentCompletedEvent { paymentId: string; bookingId: string; clientId: string; vendorId: string; amount: number; currency: string; }
// payment.failed, payment.refunded
export interface PaymentFailedEvent extends PaymentCompletedEvent { reason: string; }
export type PaymentRefundedEvent = PaymentFailedEvent;
export type PaymentEvent = PaymentCompletedEvent & { reason?: string };

// guest.reminder.requested
export interface GuestContact { guestId: string; name: string; email?: string | null; phone?: string | null; inviteLink?: string; }
export interface GuestReminderRequestedEvent { eventId: string; guests: GuestContact[]; }

// guest.invited and guest.rsvp.received are not published yet: confirm these two before building them.
export interface GuestInvitedEvent extends GuestContact { eventId: string; }
export interface GuestRsvpReceivedEvent { guestId: string; eventId: string; name: string; rsvpStatus: string; partySize: number; }
