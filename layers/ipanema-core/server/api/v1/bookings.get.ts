import type { Booking, Hall } from '#types'
import { requireApiBusiness } from '../../utils/apiTokens'
import { bookingListItem } from '../../utils/dto'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { dayBoundsUtc, tzOf } from '../../utils/time'
import { sid } from '../../utils/ids'

/**
 * Публичный API v1 (ТЗ 3.5): список броней бизнеса по токену.
 * Бизнес определяется токеном, поэтому чужой тенант недоступен по построению.
 */
export default defineIpnHandler(async (event) => {
  const { business } = await requireApiBusiness(event)
  const businessId = sid(business._id) as string
  const query = getQuery(event)

  const filter: Record<string, any> = { businessId }

  // `from`/`to` — локальные даты бизнеса; границы считаем в его таймзоне и берём
  // пересечение с периодом (документация: docs/api.md).
  const bounds = dayBoundsUtc(
    query.from ? String(query.from) : undefined,
    query.to ? String(query.to) : undefined,
    tzOf(business),
  )
  if (bounds.to) filter.startsAt = { $lt: bounds.to }
  if (bounds.from) filter.endsAt = { $gt: bounds.from }

  if (query.hallId) filter.hallId = String(query.hallId)
  if (query.status) filter.status = String(query.status)
  if (query.externalId) filter.externalId = String(query.externalId)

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
      externalId: booking.externalId || null,
      updatedAt: booking.updatedAt || null,
    })),
  }
})
