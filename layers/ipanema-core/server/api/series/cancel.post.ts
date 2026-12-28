import type { Booking, BookingSeries } from '#types'
import { ObjectId } from 'mongodb'
import { requireAccountBusiness } from '../../utils/businessContext'
import { transitionBooking } from '../../utils/bookingService'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { fail } from '../../utils/errors'
import { nowIso, sid } from '../../utils/ids'

/**
 * Отмена серии. По умолчанию снимает и будущие брони серии (прошлые остаются в
 * истории); флаг `keepBookings` оставляет брони в силе.
 */
export default defineIpnHandler(async (event) => {
  const { business, account } = await requireAccountBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  if (!params?.id) fail('VALIDATION', { field: 'id', message: 'Не указана серия' })
  const seriesId = String(params.id)

  const series = await db.collection('bookingSeries').findOne({
    _id: new ObjectId(seriesId),
    businessId,
  }) as unknown as BookingSeries | null
  if (!series) fail('VALIDATION', { field: 'id', message: 'Серия не найдена' })

  await db.collection('bookingSeries').updateOne(
    { _id: series._id },
    { $set: { status: 'cancelled', updatedAt: nowIso() } },
  )

  let cancelled = 0
  if (params?.keepBookings !== true) {
    const bookings = await db.collection('bookings').find({
      businessId,
      seriesId,
      status: { $nin: ['cancelled', 'completed', 'no_show'] },
      endsAt: { $gte: nowIso() },
    }).toArray() as unknown as Booking[]

    for (const booking of bookings) {
      await transitionBooking({ business, booking, status: 'cancelled', by: sid(account._id), payload: { reason: 'series-cancelled' } })
      cancelled += 1
    }
  }

  return { cancelled, seriesStatus: 'cancelled' }
})
