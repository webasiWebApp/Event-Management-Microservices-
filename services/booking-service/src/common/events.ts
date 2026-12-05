// Must match the vendor service's names.
export const EVENT_EXCHANGE = 'eventlink.events';
export const ROUTING_KEYS = {
  BOOKING_REQUESTED: 'booking.requested',
  BOOKING_ACCEPTED: 'booking.accepted',
  BOOKING_DECLINED: 'booking.declined',
  BOOKING_CANCELLED: 'booking.cancelled',
  EVENT_UPDATED: 'event.updated',
} as const;
