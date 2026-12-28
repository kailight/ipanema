import type { ID } from './ID'
import type { WebhookEventType } from './WebhookEventType'

/**
 * Событие для внешних систем. Пишется в той же операции, что и изменение брони
 * (нет ситуации «бронь есть, события нет»), доставляется воркером с ретраями.
 */
export default interface OutboundEvent {
  _id?: ID
  businessId: ID
  type: WebhookEventType
  bookingId?: ID | null
  subscriptionId?: ID | null
  /** Идентификатор события: он же ключ идемпотентности для получателя. */
  idempotencyKey: string
  payload: Record<string, any>
  status: 'pending' | 'delivered' | 'failed' | 'dead'
  attempts: number
  nextAttemptAt?: string
  lastError?: string
  lastStatusCode?: number
  createdAt?: string
  deliveredAt?: string
}
