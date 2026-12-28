export type BookingStatus = 'new' | 'confirmed' | 'cancelled' | 'completed' | 'no_show'

export type PaymentStatus = 'unpaid' | 'partial' | 'paid' | 'refunded'

export type BookingSource = 'admin' | 'client' | 'api' | 'recurring'

/** Переходы, разрешённые бизнес-логикой (docs/business-logic.md). */
export const ALLOWED_STATUS_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  new: ['confirmed', 'cancelled', 'no_show'],
  confirmed: ['completed', 'cancelled', 'no_show'],
  cancelled: [],
  completed: [],
  no_show: [],
}

export const TERMINAL_STATUSES: BookingStatus[] = ['cancelled', 'completed', 'no_show']
