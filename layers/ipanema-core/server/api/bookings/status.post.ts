import type { Booking, BookingStatus } from '#types'
import { ObjectId } from 'mongodb'
import { requireAccountBusiness } from '../../utils/businessContext'
import { transitionBooking } from '../../utils/bookingService'
import { bookingDetails } from '../../utils/dto'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { fail } from '../../utils/errors'
import { cleanText, sid } from '../../utils/ids'

const ALLOWED: BookingStatus[] = ['new', 'confirmed', 'cancelled', 'completed', 'no_show']

/** Смена статуса брони: подтверждение, завершение, отмена, неявка. */
export default defineIpnHandler(async (event) => {
  const { business, account } = await requireAccountBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  if (!params?.id) fail('VALIDATION', { field: 'id', message: 'Не указана бронь' })
  const status = String(params?.status) as BookingStatus
  if (!ALLOWED.includes(status)) fail('VALIDATION', { field: 'status', message: 'Неизвестный статус' })

  const booking = await db.collection('bookings').findOne({
    _id: new ObjectId(String(params.id)),
    businessId,
  }) as unknown as Booking | null
  if (!booking) fail('BOOKING_NOT_FOUND')

  const updated = await transitionBooking({
    business,
    booking,
    status,
    by: sid(account._id),
    comment: params?.comment !== undefined ? cleanText(params.comment, 500) : undefined,
  })

  return { booking: bookingDetails(updated) }
})
