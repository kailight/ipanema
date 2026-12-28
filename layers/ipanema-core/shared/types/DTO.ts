import type { ID } from './ID'
import type { BookingStatus, PaymentStatus, BookingSource } from './BookingStatus'
import type { BookingHistoryEntry, PriceSegment } from './Price'
import type WorkingHours from './WorkingHours'

/** Слот календаря: занятость и цена на конкретном шаге сетки. */
export interface CalendarSlot {
  hallId: ID
  startsAt: string
  endsAt: string
  busy: boolean
  isPast: boolean
  bookingId?: ID | null
  status?: BookingStatus
  clientName?: string
  paymentStatus?: PaymentStatus
  /** Цена слота по тарифной сетке (минорные единицы). */
  price?: number
}

/** Свободное окно для публичной страницы бронирования. */
export interface AvailabilityWindow {
  hallId: ID
  startsAt: string
  endsAt: string
  durationMinutes: number
  price: number
  remainingMinutes: number
}

/** Предпросмотр стоимости до подтверждения брони. */
export interface PricePreview {
  total: number
  currency: string
  breakdown: PriceSegment[]
  discount?: number
  promoCode?: string | null
}

export interface HallAvailability {
  hallId: ID
  name: string
  color?: string
  capacity?: number
  areaM2?: number
  workingHours: WorkingHours[]
  slotStepMinutes: number
  windows: AvailabilityWindow[]
}

export interface BookingListItem {
  _id: ID
  hallId: ID
  hallName?: string
  startsAt: string
  endsAt: string
  durationMinutes: number
  status: BookingStatus
  paymentStatus: PaymentStatus
  source: BookingSource
  clientName?: string
  clientPhone?: string
  total: number
  currency: string
  businessName?: string
  businessSlug?: string
}

export interface BookingDetails extends BookingListItem {
  comment?: string
  promoCode?: string | null
  discount?: number
  externalId?: string
  history: BookingHistoryEntry[]
}

export interface OccupancyRow {
  key: string
  label: string
  bookedMinutes: number
  availableMinutes: number
  percent: number
}

export interface AnalyticsSummary {
  from: string
  to: string
  revenue: number
  paidRevenue: number
  bookingsCount: number
  cancelledCount: number
  averageCheck: number
  cancelRate: number
  occupancy: OccupancyRow[]
  byHall: Array<{ hallId: ID; name: string; revenue: number; bookings: number; percent: number }>
  byDay: Array<{ date: string; revenue: number; bookings: number }>
  byHour: Array<{ hour: number; bookings: number; percent: number }>
  topClients: Array<{ clientId?: ID | null; name: string; phone?: string; bookings: number; revenue: number }>
}

/** Ответы создания/изменения брони с подсказкой, если время занято. */
export interface BookingConflictResponse {
  error: string
  alternatives: Array<{ startsAt: string; endsAt: string; durationMinutes: number }>
}

/** Контекст тенанта, собранный из поддомена для серверных обработчиков. */
export interface BusinessContext {
  business: any
  businessId: ID
  slug: string
}
