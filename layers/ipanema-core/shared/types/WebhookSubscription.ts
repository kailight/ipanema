import type { ID } from './ID'
import type { WebhookEventType } from './WebhookEventType'

/** Подписка бизнеса на исходящие события (ТЗ 3.5). */
export default interface WebhookSubscription {
  _id?: ID
  businessId: ID
  url: string
  /** Секрет подписи тела запроса (HMAC-SHA256). */
  secret: string
  events: WebhookEventType[]
  status: 'active' | 'disabled'
  lastDeliveryAt?: string
  lastStatusCode?: number
  lastError?: string
  createdAt?: string
}
