import type { ID } from './ID'

/** Один отрезок расчёта: минуты, попавшие в одно тарифное правило. */
export interface PriceSegment {
  tariffId: ID | null
  /** Название правила для чека; `base` — базовая цена бизнеса. */
  label: string
  from: string
  to: string
  minutes: number
  amount: number
}

/** Стоимость брони на момент её создания (не пересчитывается задним числом). */
export default interface Price {
  total: number
  currency: string
  breakdown: PriceSegment[]
}

export interface BookingHistoryEntry {
  at: string
  by?: ID | null
  action: string
  payload?: Record<string, any>
}
