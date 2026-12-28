/** События, которые платформа отправляет внешним системам (ТЗ 3.5). */
export type WebhookEventType =
  | 'booking.created'
  | 'booking.updated'
  | 'booking.cancelled'
  | 'booking.payment_changed'

export const WEBHOOK_EVENT_TYPES: WebhookEventType[] = [
  'booking.created',
  'booking.updated',
  'booking.cancelled',
  'booking.payment_changed',
]
