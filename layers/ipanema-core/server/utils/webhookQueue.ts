import { randomUUID } from 'node:crypto'
import type { Booking, Business, WebhookSubscription, WebhookEventType } from '#types'
import { db } from '../../../eve-core/server/utils/mongo/!connect'
import { buildEventPayload, newEventKey } from './webhooks'
import { nowIso, sid } from './ids'

/**
 * Очередь событий для внешних систем (ТЗ 3.5).
 *
 * `enqueueBookingEvent` вызывается в той же операции, что и изменение брони:
 * сначала пишется сама бронь, затем событие, поэтому «бронь без события» в базе
 * не остаётся. Доставку по расписанию с повторами делает отдельный воркер
 * (`server/plugins/webhook-dispatcher.server.ts`).
 *
 * Каждой подписке соответствует своя строка `outboundEvents` с уникальным
 * `idempotencyKey`; повторный вызов для той же пары (бронь, тип, подписка)
 * молча ничего не делает — так ретрай не размножает события.
 */

/** Запись в журнал интеграций (`eventLog`) — история для дашборда. */
export async function logEvent(params: {
  businessId: string
  direction: 'out' | 'in'
  type: string
  status: string
  bookingId?: string | null
  message?: string
}): Promise<void> {
  try {
    await db.collection('eventLog').insertOne({
      businessId: String(params.businessId),
      direction: params.direction,
      type: params.type,
      status: params.status,
      bookingId: params.bookingId ? String(params.bookingId) : null,
      message: params.message || '',
      at: nowIso(),
    })
  } catch (error: any) {
    // Журнал не должен ломать бизнес-операцию.
    console.error('logEvent failed', error?.message || error)
  }
}

/** Подписки бизнеса, ждущие это событие. */
export async function activeSubscriptionsFor(businessId: string, type: WebhookEventType): Promise<WebhookSubscription[]> {
  const subscriptions = await db.collection('webhookSubscriptions')
    .find({ businessId: String(businessId), status: 'active' })
    .toArray() as unknown as WebhookSubscription[]
  return subscriptions.filter(subscription => (subscription.events || []).includes(type))
}

/**
 * Создаёт по одной задаче доставки на каждую подходящую подписку. Возвращает
 * число созданных задач (0, если подписок нет).
 *
 * `keyPrefix` позволяет заменить основу ключа идемпотентности: серия броней шлёт
 * одно агрегирующее событие вместо потока событий по каждой брони.
 */
export async function enqueueBookingEvent(
  business: Business,
  type: WebhookEventType,
  booking: Booking,
  keyPrefix?: string,
): Promise<number> {
  const businessId = sid(business._id) as string
  const bookingId = sid(booking._id) as string
  const subscriptions = await activeSubscriptionsFor(businessId, type)
  const payload = buildEventPayload(type, booking, business)

  let created = 0
  for (const subscription of subscriptions) {
    const key = keyPrefix
      ? `${keyPrefix}_${sid(subscription._id)}`
      : `evt_${bookingId}_${type}_${sid(subscription._id)}`
    try {
      await db.collection('outboundEvents').insertOne({
        businessId,
        type,
        bookingId,
        subscriptionId: sid(subscription._id),
        idempotencyKey: key,
        payload,
        status: 'pending',
        attempts: 0,
        nextAttemptAt: nowIso(),
        createdAt: nowIso(),
      })
      created += 1
    } catch (error: any) {
      // Дубликат (уникальный idempotencyKey) — событие уже в очереди.
      if (error?.code !== 11000) throw error
    }
  }

  await logEvent({
    businessId,
    direction: 'out',
    type,
    status: subscriptions.length ? 'queued' : 'no_subscribers',
    bookingId,
    message: subscriptions.length ? `${created} задач(и) доставки` : 'Нет активных подписок',
  })

  return created
}

/** Ключ для входящего события, сгенерированный внешней системой не был. */
export function inboundKey(): string {
  return `in_${randomUUID().replace(/-/g, '').slice(0, 20)}`
}
