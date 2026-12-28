import { requireAccountBusiness } from '../../utils/businessContext'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { sid } from '../../utils/ids'

/**
 * Журнал интеграций: последние исходящие доставки и принятые входящие события.
 * Показывает статус, число попыток и текст ошибки — им объясняется «почему
 * внешняя система не получила бронь».
 */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const businessId = sid(business._id) as string
  const query = getQuery(event)
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 30))

  const [outbound, inbound, log] = await Promise.all([
    db.collection('outboundEvents')
      .find({ businessId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray(),
    db.collection('inboundEvents')
      .find({ businessId })
      .sort({ receivedAt: -1 })
      .limit(limit)
      .toArray(),
    db.collection('eventLog')
      .find({ businessId })
      .sort({ at: -1 })
      .limit(limit)
      .toArray(),
  ])

  return {
    outbound: outbound.map(item => ({
      id: sid(item._id),
      type: item.type,
      status: item.status,
      attempts: Number(item.attempts || 0),
      lastError: item.lastError || '',
      lastStatusCode: item.lastStatusCode ?? null,
      nextAttemptAt: item.nextAttemptAt || null,
      createdAt: item.createdAt || null,
      bookingId: sid(item.bookingId),
    })),
    inbound: inbound.map(item => ({
      id: sid(item._id),
      source: item.source,
      type: item.type,
      externalId: item.externalId,
      status: item.status,
      result: item.result || null,
      receivedAt: item.receivedAt,
    })),
    log: log.map(item => ({
      id: sid(item._id),
      direction: item.direction,
      type: item.type,
      status: item.status,
      message: item.message || '',
      at: item.at,
    })),
  }
})
