import type { Booking, Business, BookingListItem, BookingDetails, BookingHistoryEntry } from '#types'
import { sid } from './ids'

/**
 * Преобразование доменных документов в ответы API.
 *
 * Наружу отдаются строковые id и посчитанные поля (`total`, `currency`), чтобы
 * клиент не разбирал вложенную структуру цены и не завязывался на ObjectId.
 * Никакие служебные поля (хеши кодов, секреты подписок) через эти функции не
 * проходят.
 */

export function bookingTotal(booking: Partial<Booking>): number {
  const total = Number(booking?.price?.total ?? 0)
  return Number.isFinite(total) ? total : 0
}

export function bookingListItem(booking: Booking, hallName?: string): BookingListItem {
  return {
    _id: sid(booking._id) as string,
    hallId: sid(booking.hallId) as string,
    hallName,
    startsAt: booking.startsAt,
    endsAt: booking.endsAt,
    durationMinutes: Number(booking.durationMinutes || 0),
    status: booking.status,
    paymentStatus: booking.paymentStatus,
    source: booking.source,
    clientName: booking.clientName,
    clientPhone: booking.clientPhone,
    total: bookingTotal(booking),
    currency: booking?.price?.currency || 'RUB',
  }
}

export function bookingDetails(booking: Booking, hallName?: string): BookingDetails {
  return {
    ...bookingListItem(booking, hallName),
    comment: booking.comment,
    promoCode: booking.promo?.code || null,
    discount: Number(booking.promo?.discount || 0),
    externalId: booking.externalId,
    history: (booking.history || []) as BookingHistoryEntry[],
  }
}

/** Публичная карточка бизнеса: без служебных полей и списка сотрудников. */
export function publicBusiness(business: Business) {
  return {
    id: sid(business._id),
    slug: business.slug,
    name: business.name,
    timezone: business.timezone,
    currency: business.currency,
    contacts: business.contacts || {},
    bookingSettings: business.bookingSettings || {},
    defaultPricePerHour: business.defaultPricePerHour ?? null,
  }
}

/** Зал в ответе: id строкой, только клиентские поля. */
export function hallSummary(hall: any) {
  return {
    id: sid(hall._id),
    locationId: sid(hall.locationId),
    name: hall.name,
    capacity: hall.capacity ?? null,
    areaM2: hall.areaM2 ?? null,
    description: hall.description || '',
    color: hall.color || null,
    status: hall.status,
    workingHours: hall.workingHours || [],
    slotStepMinutes: hall.slotStepMinutes ?? null,
    onlineBooking: Boolean(hall.onlineBooking),
    createdAt: hall.createdAt,
  }
}
