import type { ID } from './ID'

/**
 * Правило тарифной сетки (ТЗ 3.3). Часовой пояс времени — таймзона бизнеса.
 * Правило без `hallId` действует на все залы; правило зала приоритетнее.
 */
export default interface Tariff {
  _id?: ID
  businessId: ID
  hallId?: ID | null
  name: string
  /** При равной специфичности выбирается правило с большим priority. */
  priority: number
  /** Дни недели (0 — воскресенье … 6 — суббота). Пустой массив — все дни. */
  daysOfWeek: number[]
  timeFrom: string
  timeTo: string
  /** Цена за час в минорных единицах (копейки), целое число. */
  pricePerHour: number
  /** Минимальная продолжительность брони по этому правилу, если задана. */
  minDurationMinutes?: number
  /** Период действия правила. */
  validFrom?: string
  validTo?: string
  createdAt?: string
  updatedAt?: string
}
