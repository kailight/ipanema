import type { Booking } from '#types'
import { ObjectId } from 'mongodb'
import { requireAccountBusiness } from '../../utils/businessContext'
import { moveBooking } from '../../utils/bookingService'
import { bookingDetails } from '../../utils/dto'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { fail } from '../../utils/errors'
import { sid } from '../../utils/ids'

/** Перенос брони на другое время с пересчётом цены. */
export default defineIpnHandler(async (event) => {
  const { business, account } = await requireAccountBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  if (!params?.id) fail('VALIDATION', { field: 'id', message: 'Не указана бронь' })
  if (!params?.startsAt || !params?.endsAt) fail('VALIDATION', { field: 'startsAt', message: 'Укажите новое время' })

  const booking = await db.collection('bookings').findOne({
    _id: new ObjectId(String(params.id)),
    businessId,
  }) as unknown as Booking | null
  if (!booking) fail('BOOKING_NOT_FOUND')

  const updated = await moveBooking({
    business,
    booking,
    startsAt: String(params.startsAt),
    endsAt: String(params.endsAt),
    by: sid(account._id),
  })

  return { booking: bookingDetails(updated) }
})
