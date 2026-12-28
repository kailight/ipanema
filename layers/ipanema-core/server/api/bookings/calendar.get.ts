import type { Booking, Hall } from '#types'
import { ObjectId } from 'mongodb'
import { requireAccountBusiness } from '../../utils/businessContext'
import { bookingListItem } from '../../utils/dto'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { dayjs, tzOf } from '../../utils/time'
import { sid } from '../../utils/ids'

/**
 * Календарь загрузки: брони за период по всем залам бизнеса (ТЗ 3.4).
 *
 * Отдаём залы и брони, а сетку рисует клиент: так ответ не зависит от шага
 * сетки и числа залов, а один и тот же вызов обслуживает день, неделю и месяц.
 * По умолчанию — ближайшая неделя.
 */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const businessId = sid(business._id) as string
  const query = getQuery(event)

  const tz = tzOf(business)
  const from = query.from
    ? dayjs.tz(String(query.from), tz).startOf('day').toISOString()
    : dayjs.tz(dayjs().tz(tz).format('YYYY-MM-DD'), tz).startOf('day').toISOString()
  const to = query.to
    ? dayjs.tz(String(query.to), tz).add(1, 'day').startOf('day').toISOString()
    : dayjs(from).add(7, 'day').toISOString()

  const hallFilter: Record<string, any> = { businessId, status: { $ne: 'removed' } }
  if (query.hallId) hallFilter._id = toObjectId(query.hallId)

  const halls = await db.collection('halls')
    .find(hallFilter)
    .sort({ name: 1 })
    .toArray() as unknown as Hall[]

  const bookingFilter: Record<string, any> = {
    businessId,
    // Пересечение с периодом: начало раньше конца окна и конец позже начала.
    startsAt: { $lt: to },
    endsAt: { $gt: from },
  }
  if (query.hallId) bookingFilter.hallId = String(query.hallId)
  if (query.includeCancelled !== 'true') bookingFilter.status = { $ne: 'cancelled' }

  const bookings = await db.collection('bookings')
    .find(bookingFilter)
    .sort({ startsAt: 1 })
    .toArray() as unknown as Booking[]

  const hallNames = new Map(halls.map(hall => [sid(hall._id) as string, hall.name]))

  return {
    from,
    to,
    halls: halls.map(hall => ({
      id: sid(hall._id),
      name: hall.name,
      color: hall.color || null,
      slotStepMinutes: hall.slotStepMinutes ?? business.bookingSettings?.slotStepMinutes ?? 30,
      workingHours: hall.workingHours || [],
      onlineBooking: Boolean(hall.onlineBooking),
    })),
    bookings: bookings.map(booking => bookingListItem(booking, hallNames.get(sid(booking.hallId) as string))),
  }
})

function toObjectId(value: any) {
  return new ObjectId(String(value))
}
