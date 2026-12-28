import { createHmac, randomUUID } from 'node:crypto'
import type { Booking, Business, WebhookSubscription, WebhookEventType } from '#types'
import { dayjs } from './time'

/** Задержки повторов в минутах: 1 мин, 5 мин, 30 мин, 2 ч, 12 ч. */
export const RETRY_DELAYS_MINUTES = [1, 5, 30, 120, 720]
export const MAX_ATTEMPTS = RETRY_DELAYS_MINUTES.length
/** Таймаут доставки: внешняя система не должна тормозить наш процесс. */
export const DELIVERY_TIMEOUT_MS = 8000

export function newEventKey(): string {
  return `evt_${randomUUID().replace(/-/g, '').slice(0, 24)}`
}

/** Полезная нагрузка события для внешней системы. */
export function buildEventPayload(type: WebhookEventType, booking: Booking, business?: Business | null) {
  return {
    id: booking.idempotencyKey || booking._id,
    type,
    at: new Date().toISOString(),
    business: business
      ? { id: String(business._id), slug: business.slug, name: business.name, timezone: business.timezone }
      : undefined,
    booking: {
      id: String(booking._id),
      hallId: String(booking.hallId),
      locationId: booking.locationId ? String(booking.locationId) : null,
      startsAt: booking.startsAt,
      endsAt: booking.endsAt,
      durationMinutes: booking.durationMinutes,
      status: booking.status,
      paymentStatus: booking.paymentStatus,
      source: booking.source,
      price: booking.price,
      promoCode: booking.promo?.code || null,
      externalId: booking.externalId || null,
      comment: booking.comment || null,
      client: {
        id: booking.clientId ? String(booking.clientId) : null,
        name: booking.clientName || null,
        phone: booking.clientPhone || null,
      },
    },
  }
}

/** Подпись тела события: `sha256=<HMAC-SHA256(тело, секрет подписки)>`. */
export function signPayload(secret: string, body: string): string {
  return `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`
}

export function nextAttemptAt(attempt: number, from = new Date()): string {
  const delay = RETRY_DELAYS_MINUTES[Math.min(attempt, RETRY_DELAYS_MINUTES.length - 1)] || 60
  return dayjs(from).add(delay, 'minute').toISOString()
}

/**
 * Одна попытка доставки события. Возвращает результат вместо исключения:
 * вызывающий код пишет его в `outboundEvents` (attempts, lastError, status).
 */
export async function deliverEvent(
  subscription: WebhookSubscription,
  event: { idempotencyKey: string; type: string; payload: Record<string, any> },
): Promise<{ ok: boolean; statusCode?: number; error?: string }> {
  const body = JSON.stringify({
    id: event.idempotencyKey,
    type: event.type,
    ...event.payload,
  })

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), DELIVERY_TIMEOUT_MS)

  try {
    const response = await fetch(subscription.url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-ipn-event': event.type,
        'x-ipn-delivery': event.idempotencyKey,
        'x-ipn-signature': signPayload(subscription.secret, body),
        'idempotency-key': event.idempotencyKey,
      },
      body,
      signal: controller.signal,
    })

    if (!response.ok) {
      return { ok: false, statusCode: response.status, error: `HTTP ${response.status}` }
    }
    return { ok: true, statusCode: response.status }
  } catch (error: any) {
    return { ok: false, error: error?.name === 'AbortError' ? 'timeout' : String(error?.message || error) }
  } finally {
    clearTimeout(timer)
  }
}
