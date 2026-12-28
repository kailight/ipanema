import type { Booking, BookingStatus } from '#types'
import { ObjectId } from 'mongodb'
import { requireApiBusiness } from '../../utils/apiTokens'
import { moveBooking, transitionBooking, updateBookingPayment } from '../../utils/bookingService'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { fail } from '../../utils/errors'
import { cleanText, nowIso, sid } from '../../utils/ids'
import { logEvent } from '../../utils/webhookQueue'

/**
 * Входящие события от внешних систем (ТЗ 3.5) — например, из имитации amoCRM.
 *
 * Идемпотентность держит уникальный индекс `inboundEvents
 * { businessId, source, externalId }`: повторная доставка того же события
 * отвергается базой, а не проверкой «а не видели ли мы это». Поэтому ретрай
 * внешней системы безопасен и не отменяет бронь дважды.
 *
 * Авторизация — по токену доступа бизнеса (`Authorization: Bearer …`), поэтому
 * внешняя система может трогать только свой тенант.
 */
export default defineIpnHandler(async (event) => {
  const { business } = await requireApiBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  const externalId = cleanText(params?.externalId, 120)
  const type = cleanText(params?.type, 60)
  const payload = params?.payload && typeof params.payload === 'object' ? params.payload : {}

  if (!externalId) fail('VALIDATION', { field: 'externalId', message: 'Укажите externalId' })
  if (!type) fail('VALIDATION', { field: 'type', message: 'Укажите type' })

  const receivedAt = nowIso()
  try {
    await db.collection('inboundEvents').insertOne({
      businessId,
      source: 'api',
      externalId,
      type,
      payload,
      status: 'processed',
      receivedAt,
    })
  } catch (error: any) {
    if (error?.code === 11000) {
      return { duplicate: true, externalId, message: 'Событие уже обработано' }
    }
    throw error
  }

  const outcome = await applyInbound(business, type, payload)

  await db.collection('inboundEvents').updateOne(
    { businessId, source: 'api', externalId },
    { $set: { status: outcome.status, result: outcome.result, processedAt: nowIso() } },
  )

  await logEvent({
    businessId,
    direction: 'in',
    type,
    status: outcome.status,
    bookingId: outcome.result?.bookingId || null,
    message: outcome.result?.reason || '',
  })

  return { duplicate: false, externalId, ...outcome }
})

async function applyInbound(business: any, type: string, payload: any) {
  const businessId = sid(business._id) as string

  if (type === 'ping') {
    return { status: 'processed' as const, result: { ok: true, business: business.slug } }
  }

  const filter: Record<string, any> = { businessId }
  if (payload?.bookingId) filter._id = String(payload.bookingId)
  else if (payload?.externalId) filter.externalId = String(payload.externalId)
  else return { status: 'rejected' as const, result: { reason: 'Не указан bookingId или externalId' } }

  // `_id` — ObjectId; если пришёл именно он, приводим корректно.
  const booking = await db.collection('bookings').findOne(
    payload?.bookingId ? { _id: toObjectId(payload.bookingId), businessId } : filter,
  ) as unknown as Booking | null

  if (!booking) return { status: 'rejected' as const, result: { reason: 'Бронь не найдена' } }

  const bookingId = sid(booking._id) as string

  try {
    if (type === 'booking.cancelled') {
      await transitionBooking({ business, booking, status: 'cancelled', payload: { source: 'external' } })
      return { status: 'processed' as const, result: { bookingId, applied: 'cancelled' } }
    }

    if (type === 'booking.paid' || type === 'booking.payment_changed') {
      const paymentStatus = ['unpaid', 'partial', 'paid', 'refunded'].includes(String(payload?.paymentStatus))
        ? payload.paymentStatus
        : 'paid'
      await updateBookingPayment({ business, booking, paymentStatus, paidAmount: payload?.paidAmount })
      return { status: 'processed' as const, result: { bookingId, applied: `payment:${paymentStatus}` } }
    }

    if (type === 'booking.updated') {
      if (payload?.startsAt && payload?.endsAt) {
        await moveBooking({ business, booking, startsAt: String(payload.startsAt), endsAt: String(payload.endsAt) })
        return { status: 'processed' as const, result: { bookingId, applied: 'moved' } }
      }
      if (payload?.status) {
        await transitionBooking({ business, booking, status: String(payload.status) as BookingStatus })
        return { status: 'processed' as const, result: { bookingId, applied: `status:${payload.status}` } }
      }
      return { status: 'rejected' as const, result: { reason: 'Нечего менять' } }
    }

    return { status: 'rejected' as const, result: { reason: `Неизвестный тип ${type}` } }
  } catch (error: any) {
    return { status: 'failed' as const, result: { bookingId, reason: error?.message || String(error) } }
  }
}

function toObjectId(value: any) {
  return new ObjectId(String(value))
}
