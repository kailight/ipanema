import { requireAccountBusiness } from '../../utils/businessContext'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { nowIso, sid } from '../../utils/ids'

/**
 * Состояние имитации amoCRM для страницы `/dashboard/amo-emu` (ТЗ 3.5).
 *
 * Приёмник вебхуков живёт внутри приложения, поэтому «внешняя сторона» — это
 * документ `mockSystems` с адресом приёмника, токеном доступа и секретом
 * подписи. Обычно эти значения лежали бы в настройках чужой CRM; здесь они
 * выдаются сотруднику бизнеса, чтобы он мог проверить доставку вручную.
 */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const businessId = sid(business._id) as string

  const [system, subscription, deliveries, outbound, inbound] = await Promise.all([
    db.collection('mockSystems').findOne({ businessId, kind: 'amocrm' }),
    db.collection('webhookSubscriptions').findOne({ businessId, status: 'active' }, { sort: { createdAt: -1 } }),
    db.collection('mockDeliveries')
      .find({ businessId })
      .sort({ receivedAt: -1 })
      .limit(25)
      .toArray(),
    db.collection('outboundEvents')
      .find({ businessId })
      .sort({ createdAt: -1 })
      .limit(15)
      .toArray(),
    db.collection('inboundEvents')
      .find({ businessId })
      .sort({ receivedAt: -1 })
      .limit(15)
      .toArray(),
  ])

  return {
    system: system
      ? {
          baseUrl: system.baseUrl,
          receiveUrl: system.receiveUrl,
          token: system.token,
          secret: system.secret,
          subscriptionId: sid(system.subscriptionId),
          createdAt: system.createdAt || null,
        }
      : null,
    subscription: subscription
      ? {
          id: sid(subscription._id),
          url: subscription.url,
          events: subscription.events || [],
          status: subscription.status,
          lastDeliveryAt: subscription.lastDeliveryAt || null,
          lastStatusCode: subscription.lastStatusCode ?? null,
          lastError: subscription.lastError || '',
        }
      : null,
    deliveries: deliveries.map(item => ({
      id: sid(item._id),
      eventId: item.eventId,
      type: item.type,
      valid: item.valid !== false,
      duplicates: Number(item.duplicates || 0),
      bookingId: item.bookingId || null,
      receivedAt: item.receivedAt || null,
      body: item.body || '',
    })),
    outbound: outbound.map(item => ({
      id: sid(item._id),
      type: item.type,
      status: item.status,
      attempts: Number(item.attempts || 0),
      lastError: item.lastError || '',
      lastStatusCode: item.lastStatusCode ?? null,
      createdAt: item.createdAt || null,
    })),
    inbound: inbound.map(item => ({
      id: sid(item._id),
      type: item.type,
      externalId: item.externalId,
      status: item.status,
      receivedAt: item.receivedAt || null,
    })),
    checkedAt: nowIso(),
  }
})
