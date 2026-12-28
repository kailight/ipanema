import type { Booking, Business } from '#types'
import { ObjectId } from 'mongodb'
import { transitionBooking } from '../../utils/bookingService'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { fail } from '../../utils/errors'
import { dayjs } from '../../utils/time'
import { cleanText, sid } from '../../utils/ids'

/**
 * Отмена брони самим клиентом. Политика бизнеса `cancelBeforeHours` не даёт
 * отменить бронь слишком поздно: владелец должен успеть перепродать время.
 */
export default defineIpnHandler(async (event) => {
  const account = await requireAccount(event)
  const params = await useParams(event)
  const accountId = sid(account._id) as string
  const phone = String(account.phone || '')

  if (!params?.id) fail('VALIDATION', { field: 'id', message: 'Не указана бронь' })

  const booking = await db.collection('bookings').findOne({ _id: new ObjectId(String(params.id)) }) as unknown as Booking | null
  if (!booking) fail('BOOKING_NOT_FOUND')

  const cards = await db.collection('businessClients')
    .find({ businessId: String(booking.businessId), $or: [{ accountId }, ...(phone ? [{ phone }] : [])] })
    .toArray()
  // Пустой телефон не доказывает владение: у броней, созданных сотрудником без
  // телефона, `clientPhone` тоже пустой, и `'' === ''` открывало бы чужую бронь.
  const owns = (phone !== '' && String(booking.clientPhone || '') === phone)
    || cards.some(card => sid(card._id) === sid(booking.clientId))
  if (!owns) fail('FORBIDDEN')

  const business = await db.collection('businesses').findOne({ _id: toObjectId(booking.businessId) }) as unknown as Business | null
  if (!business) fail('BUSINESS_NOT_FOUND')

  const cancelBeforeHours = Number(business.bookingSettings?.cancelBeforeHours || 0)
  if (cancelBeforeHours > 0) {
    const deadline = dayjs(booking.startsAt).subtract(cancelBeforeHours, 'hour')
    if (dayjs().isAfter(deadline)) {
      fail('VALIDATION', { message: `Отмена возможна не позднее чем за ${cancelBeforeHours} ч до начала` })
    }
  }

  const updated = await transitionBooking({
    business,
    booking,
    status: 'cancelled',
    payload: { byClient: true },
    comment: cleanText(params?.reason, 500),
  })

  return { cancelled: true, bookingId: sid(updated._id), status: updated.status }
})

function toObjectId(value: any) {
  return new ObjectId(String(value))
}
