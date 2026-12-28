import type { WebhookSubscription } from '#types'
import { ObjectId } from 'mongodb'
import { requireAccountBusiness } from '../../utils/businessContext'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { deliverEvent } from '../../utils/webhooks'
import { logEvent } from '../../utils/webhookQueue'
import { fail } from '../../utils/errors'
import { nowIso, sid } from '../../utils/ids'

/**
 * Тестовая доставка: отправляет событие `ping` прямо сейчас и возвращает ответ
 * принимающей системы. Так подписку проверяют до первой реальной брони.
 */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  if (!params?.id) fail('VALIDATION', { field: 'id', message: 'Не указана подписка' })
  const subscription = await db.collection('webhookSubscriptions').findOne({
    _id: new ObjectId(String(params.id)),
    businessId,
  }) as unknown as WebhookSubscription | null
  if (!subscription) fail('VALIDATION', { field: 'id', message: 'Подписка не найдена' })

  const key = `ping_${subscription._id}_${Date.now()}`
  const result = await deliverEvent(subscription, {
    idempotencyKey: key,
    type: 'ping',
    payload: {
      at: nowIso(),
      business: { id: businessId, slug: business.slug, name: business.name },
      booking: null,
    },
  })

  await db.collection('webhookSubscriptions').updateOne({ _id: subscription._id }, {
    $set: {
      lastDeliveryAt: nowIso(),
      lastStatusCode: result.statusCode ?? null,
      lastError: result.error || '',
    },
  })

  await logEvent({
    businessId,
    direction: 'out',
    type: 'ping',
    status: result.ok ? 'delivered' : 'failed',
    message: result.ok ? `HTTP ${result.statusCode}` : result.error,
  })

  return { ok: result.ok, statusCode: result.statusCode ?? null, error: result.error || null }
})
