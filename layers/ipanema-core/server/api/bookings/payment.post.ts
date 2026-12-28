import type { Booking } from '#types'
import { ObjectId } from 'mongodb'
import { requireAccountBusiness } from '../../utils/businessContext'
import { updateBookingPayment } from '../../utils/bookingService'
import { bookingDetails } from '../../utils/dto'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { fail } from '../../utils/errors'
import { sid } from '../../utils/ids'

const PAYMENT_STATUSES = ['unpaid', 'partial', 'paid', 'refunded']

/** Оплата брони (ТЗ 3.6.3): статус оплаты и внесённая сумма. */
export default defineIpnHandler(async (event) => {
  const { business, account } = await requireAccountBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  if (!params?.id) fail('VALIDATION', { field: 'id', message: 'Не указана бронь' })
  const paymentStatus = String(params?.paymentStatus)
  if (!PAYMENT_STATUSES.includes(paymentStatus)) {
    fail('VALIDATION', { field: 'paymentStatus', message: 'Неизвестный статус оплаты' })
  }

  const booking = await db.collection('bookings').findOne({
    _id: new ObjectId(String(params.id)),
    businessId,
  }) as unknown as Booking | null
  if (!booking) fail('BOOKING_NOT_FOUND')

  const updated = await updateBookingPayment({
    business,
    booking,
    paymentStatus: paymentStatus as Booking['paymentStatus'],
    paidAmount: params?.paidAmount === undefined ? undefined : Number(params.paidAmount),
    by: sid(account._id),
  })

  return { booking: bookingDetails(updated) }
})
