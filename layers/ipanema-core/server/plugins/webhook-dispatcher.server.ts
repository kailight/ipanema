import type { OutboundEvent, WebhookSubscription } from '#types'
import { ObjectId } from 'mongodb'
import { db } from '../../../eve-core/server/utils/mongo/!connect'
import { DELIVERY_TIMEOUT_MS, MAX_ATTEMPTS, deliverEvent, nextAttemptAt } from '../utils/webhooks'
import { logEvent } from '../utils/webhookQueue'
import { nowIso, sid } from '../utils/ids'

/**
 * Доставка исходящих событий (ТЗ 3.5).
 *
 * Раз в N секунд забирает готовые к отправке задачи и делает по одной попытке.
 * Успех → `delivered`; ошибка → `failed` с временем следующей попытки по
 * расписанию с затуханием; после исчерпания попыток → `dead`. Идемпотентность на
 * стороне получателя обеспечивает `Idempotency-Key` = id события, поэтому
 * повторная доставка безопасна.
 *
 * Реализовано интервалом в процессе: для прототипа этого достаточно, а
 * ограничение («нет отдельного воркера, две копии процесса могут взять одну
 * задачу») зафиксировано в docs/architecture.md.
 */
const BATCH = 20
const TICK_MS = Number(process.env.WEBHOOK_TICK_MS || (import.meta.dev ? 15000 : 60000))

let running = false

async function tick() {
  if (running) return
  running = true
  try {
    const due = await db.collection('outboundEvents')
      .find({ status: { $in: ['pending', 'failed'] }, nextAttemptAt: { $lte: nowIso() } })
      .sort({ nextAttemptAt: 1 })
      .limit(BATCH)
      .toArray() as unknown as OutboundEvent[]

    for (const event of due) {
      const subscription = event.subscriptionId
        ? await db.collection('webhookSubscriptions').findOne({ _id: toObjectId(event.subscriptionId) }) as unknown as WebhookSubscription | null
        : null

      // Подписка удалена или выключена — задачу закрываем без отправки.
      if (!subscription || subscription.status !== 'active') {
        await db.collection('outboundEvents').updateOne(
          { _id: event._id },
          { $set: { status: 'dead', lastError: 'Подписка недоступна', deliveredAt: nowIso() } },
        )
        await logEvent({
          businessId: String(event.businessId),
          direction: 'out',
          type: String(event.type),
          status: 'dead',
          bookingId: sid(event.bookingId),
          message: 'Подписка недоступна',
        })
        continue
      }

      const result = await deliverEvent(subscription, {
        idempotencyKey: event.idempotencyKey,
        type: String(event.type),
        payload: event.payload,
      })

      const attempts = Number(event.attempts || 0) + 1
      const patch: Record<string, any> = {
        attempts,
        lastError: result.error || '',
        lastStatusCode: result.statusCode ?? null,
        subscriptionId: event.subscriptionId,
      }

      if (result.ok) {
        patch.status = 'delivered'
        patch.deliveredAt = nowIso()
      } else if (attempts >= MAX_ATTEMPTS) {
        patch.status = 'dead'
        patch.nextAttemptAt = null
      } else {
        patch.status = 'failed'
        patch.nextAttemptAt = nextAttemptAt(attempts)
      }

      await db.collection('outboundEvents').updateOne({ _id: event._id }, { $set: patch })
      await db.collection('webhookSubscriptions').updateOne({ _id: subscription._id }, {
        $set: {
          lastDeliveryAt: nowIso(),
          lastStatusCode: result.statusCode ?? null,
          lastError: result.error || '',
        },
      })
      await logEvent({
        businessId: String(event.businessId),
        direction: 'out',
        type: String(event.type),
        status: String(patch.status),
        bookingId: sid(event.bookingId),
        message: result.error || `HTTP ${result.statusCode}`,
      })
    }
  } catch (error: any) {
    console.error('ipanema-core: сбой воркера вебхуков —', error?.message || error)
  } finally {
    running = false
  }
}

export default defineNitroPlugin(() => {
  const timer = setInterval(tick, Math.max(DELIVERY_TIMEOUT_MS, TICK_MS))
  // Не держим процесс из-за таймера.
  if (typeof timer.unref === 'function') timer.unref()
  console.info(`ipanema-core: воркер вебхуков запущен (интервал ${Math.round(Math.max(DELIVERY_TIMEOUT_MS, TICK_MS) / 1000)} с)`)
})

function toObjectId(value: any) {
  return new ObjectId(String(value))
}
