import type { Booking, Hall } from '#types'
import { requireAccountBusiness } from '../../utils/businessContext'
import { bookingListItem } from '../../utils/dto'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { sid } from '../../utils/ids'

/** Список броней с фильтрами: период, зал, статус, клиент, поиск по имени/телефону. */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const businessId = sid(business._id) as string
  const query = getQuery(event)

  const filter: Record<string, any> = { businessId }
  if (query.from) filter.startsAt = { ...(filter.startsAt || {}), $gte: String(query.from) }
  if (query.to) filter.endsAt = { ...(filter.endsAt || {}), $lte: String(query.to) }
  if (query.hallId) filter.hallId = String(query.hallId)
  if (query.clientId) filter.clientId = String(query.clientId)
  if (query.status) filter.status = String(query.status)
  if (query.paymentStatus) filter.paymentStatus = String(query.paymentStatus)

  const q = String(query.q || '').trim()
  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    filter.$or = [
      { clientName: { $regex: escaped, $options: 'i' } },
      { clientPhone: { $regex: escaped, $options: 'i' } },
    ]
  }

  const limit = Math.min(200, Math.max(1, Number(query.limit) || 50))
  const offset = Math.max(0, Number(query.offset) || 0)

  const [bookings, total, halls] = await Promise.all([
    db.collection('bookings').find(filter).sort({ startsAt: -1 }).skip(offset).limit(limit).toArray() as unknown as Promise<Booking[]>,
    db.collection('bookings').countDocuments(filter),
    db.collection('halls').find({ businessId }).toArray() as unknown as Promise<Hall[]>,
  ])

  const hallNames = new Map(halls.map(hall => [sid(hall._id) as string, hall.name]))

  return {
    total,
    limit,
    offset,
    bookings: bookings.map(booking => ({
      ...bookingListItem(booking, hallNames.get(sid(booking.hallId) as string)),
      comment: booking.comment || '',
      promoCode: booking.promo?.code || null,
      externalId: booking.externalId || '',
    })),
  }
})
