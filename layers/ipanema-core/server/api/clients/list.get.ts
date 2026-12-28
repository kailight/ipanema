import type { BusinessClient } from '#types'
import { requireAccountBusiness } from '../../utils/businessContext'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { sid } from '../../utils/ids'

/**
 * База клиентов бизнеса (ТЗ 3.6): карточки с числом визитов и последним визитом.
 * Клиент заводится автоматически при первой брони; здесь — список и поиск.
 */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const businessId = sid(business._id) as string
  const query = getQuery(event)

  const filter: Record<string, any> = { businessId }
  const q = String(query.q || '').trim()
  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    filter.$or = [
      { name: { $regex: escaped, $options: 'i' } },
      { phone: { $regex: escaped, $options: 'i' } },
    ]
  }
  if (query.tag) filter.tags = String(query.tag)

  const limit = Math.min(200, Math.max(1, Number(query.limit) || 100))
  const clients = await db.collection('businessClients')
    .find(filter)
    .sort({ lastVisitAt: -1, createdAt: -1 })
    .limit(limit)
    .toArray() as unknown as BusinessClient[]

  const ids = clients.map(client => sid(client._id))
  const bookings = ids.length
    ? await db.collection('bookings')
      .find({ businessId, clientId: { $in: ids }, status: { $ne: 'cancelled' } })
      .toArray()
    : []

  const stats = new Map<string, { bookings: number; revenue: number; firstVisitAt?: string; lastVisitAt?: string }>()
  for (const booking of bookings) {
    const key = String(booking.clientId)
    const row = stats.get(key) || { bookings: 0, revenue: 0 }
    row.bookings += 1
    row.revenue += Number(booking.price?.total || 0)
    if (!row.firstVisitAt || String(booking.startsAt) < row.firstVisitAt) row.firstVisitAt = String(booking.startsAt)
    if (!row.lastVisitAt || String(booking.startsAt) > row.lastVisitAt) row.lastVisitAt = String(booking.startsAt)
    stats.set(key, row)
  }

  return {
    clients: clients.map(client => {
      const key = sid(client._id) as string
      const row = stats.get(key) || { bookings: 0, revenue: 0 }
      return {
        _id: key,
        name: client.name || '',
        phone: client.phone,
        note: client.note || '',
        tags: client.tags || [],
        visitsCount: Number(client.visitsCount || 0),
        lastVisitAt: client.lastVisitAt || row.lastVisitAt || null,
        bookingsCount: row.bookings,
        revenue: row.revenue,
      }
    }),
  }
})
