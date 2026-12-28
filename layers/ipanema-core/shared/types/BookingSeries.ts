import type { ID } from './ID'

export interface SeriesConflict {
  date: string
  reason: string
}

/** Регулярная бронь (ТЗ 3.6.2): шаблон, из которого генератор создаёт брони. */
export default interface BookingSeries {
  _id?: ID
  businessId: ID
  hallId: ID
  name?: string
  /** Дни недели, как в рабочем времени (0 — воскресенье … 6 — суббота). */
  weekdays: number[]
  /** Локальное время начала в таймзоне бизнеса, `HH:mm`. */
  timeFrom: string
  durationMinutes: number
  /** Первая дата генерации, `YYYY-MM-DD` (локальная). */
  dateFrom: string
  dateUntil?: string
  untilCount?: number
  status: 'active' | 'cancelled'
  createdBy?: ID | null
  generatedCount: number
  conflicts: SeriesConflict[]
  createdAt?: string
}
