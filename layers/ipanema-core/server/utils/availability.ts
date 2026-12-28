import type { Business, Hall, Tariff, Booking, AvailabilityWindow, PricePreview } from '#types'
import { db } from '../../../eve-core/server/utils/mongo/!connect'
import { calculatePrice } from './pricing'
import { addMinutes, dayjs, minutesBetween, tzOf } from './time'
import { freeWindows, occupiedRanges } from './slots'
import { sid } from './ids'

/**
 * Доступность залов: занятые интервалы, свободные окна с ценой и предпросмотр
 * стоимости. Логика окон живёт в `slots.ts`; здесь — сбор данных из Mongo и
 * расстановка цен.
 */

/** Брони, занимающие время зала в интервале (отменённые не считаются). */
export async function hallBusyRanges(
  businessId: string,
  hallId: string,
  from: string,
  to: string,
  options: { ignoreBookingId?: string } = {},
): Promise<Array<{ startsAt: string; endsAt: string; bookingId: string }>> {
  const filter: Record<string, any> = {
    businessId: String(businessId),
    hallId: String(hallId),
    status: { $nin: ['cancelled'] },
    // Пересечение интервалов: начало раньше конца окна и конец позже начала.
    startsAt: { $lt: to },
    endsAt: { $gt: from },
  }
  if (options.ignoreBookingId) filter._id = { $ne: options.ignoreBookingId }

  const bookings = await db.collection('bookings')
    .find(filter, { projection: { startsAt: 1, endsAt: 1 } })
    .sort({ startsAt: 1 })
    .toArray()

  return bookings.map(booking => ({
    startsAt: String(booking.startsAt),
    endsAt: String(booking.endsAt),
    bookingId: sid(booking._id) as string,
  }))
}

/** Окна для публичной страницы: границы и цена каждой опции. */
export function availabilityWindows(params: {
  business: Business
  hall: Hall
  tariffs: Tariff[]
  from: string
  to: string
  busy: Array<{ startsAt: string; endsAt: string }>
  durationMinutes?: number
}): AvailabilityWindow[] {
  const { business, hall, tariffs, from, to } = params
  const duration = Number(params.durationMinutes || 0)

  const windows = freeWindows({
    business,
    hall,
    from,
    to,
    busy: params.busy,
    ...(duration ? { minWindowMinutes: duration, maxWindowMinutes: duration } : {}),
  })

  return windows.map(window => {
    const endsAt = duration
      ? addMinutes(window.startsAt, duration)
      : window.endsAt
    const price = safePrice(business, hall, tariffs, window.startsAt, endsAt)
    return {
      hallId: sid(hall._id) as string,
      startsAt: window.startsAt,
      endsAt,
      durationMinutes: duration || window.durationMinutes,
      price: price.total,
      remainingMinutes: window.remainingMinutes,
    }
  })
}

/** Цена или 0, когда тариф не покрывает время (для витрины это не ошибка). */
function safePrice(business: Business, hall: Hall, tariffs: Tariff[], startsAt: string, endsAt: string) {
  try {
    return calculatePrice({ business, hall, tariffs, startsAt, endsAt }).price
  } catch {
    return { total: 0, currency: business?.currency || 'RUB', breakdown: [] }
  }
}

/** Предпросмотр стоимости брони с учётом промокода. */
export function previewPrice(params: {
  business: Business
  hall: Hall
  tariffs: Tariff[]
  startsAt: string
  endsAt: string
  promo?: any
}): PricePreview {
  const { price, discount, promoCode } = calculatePrice({
    business: params.business,
    hall: params.hall,
    tariffs: params.tariffs,
    startsAt: params.startsAt,
    endsAt: params.endsAt,
    promo: params.promo || null,
  })

  return {
    total: price.total,
    currency: price.currency,
    breakdown: price.breakdown,
    discount,
    promoCode,
  }
}

/** Занятые интервалы зала, расширенные буфером, как их видят расчёты окон. */
export function bufferedBusy(business: Business, busy: Array<{ startsAt: string; endsAt: string }>) {
  const buffer = Number(business?.bookingSettings?.bufferMinutes || 0)
  return occupiedRanges(busy, buffer)
}

/** Полные сутки локальной даты бизнеса `[00:00, 24:00)` в UTC. */
export function daySlotRange(business: Business, dateKey: string): { from: string; to: string } {
  const tz = tzOf(business)
  const from = dayjs.tz(`${dateKey} 00:00`, 'YYYY-MM-DD HH:mm', tz)
  return { from: from.toISOString(), to: from.add(1, 'day').toISOString() }
}

/** Длительность интервала в минутах — общая проверка для обработчиков. */
export function intervalMinutes(startsAt: string, endsAt: string): number {
  return minutesBetween(startsAt, endsAt)
}
