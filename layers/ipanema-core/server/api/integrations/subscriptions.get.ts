import type { WebhookSubscription } from '#types'
import { requireAccountBusiness } from '../../utils/businessContext'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { sid } from '../../utils/ids'

/**
 * Подписки на события (ТЗ 3.5). Секрет наружу не отдаётся: он показывается
 * один раз при создании подписки, чтобы его скопировали в принимающую систему.
 */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const subscriptions = await db.collection('webhookSubscriptions')
    .find({ businessId: sid(business._id) })
    .sort({ createdAt: -1 })
    .toArray() as unknown as WebhookSubscription[]

  return {
    subscriptions: subscriptions.map(subscription => ({
      _id: sid(subscription._id),
      url: subscription.url,
      events: subscription.events || [],
      status: subscription.status,
      lastDeliveryAt: subscription.lastDeliveryAt || null,
      lastStatusCode: subscription.lastStatusCode ?? null,
      lastError: subscription.lastError || null,
      createdAt: subscription.createdAt || null,
    })),
  }
})
