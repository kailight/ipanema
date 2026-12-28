import type { ID } from './ID'

/** Промокод бизнеса (ТЗ 3.6.1). Скидка применяется к итоговой стоимости брони. */
export default interface PromoCode {
  _id?: ID
  businessId: ID
  /** Код вводится без учёта регистра. */
  code: string
  kind: 'percent' | 'fixed'
  /** Процент (0–100) или сумма в минорных единицах. */
  value: number
  /** Пустой массив — код действует для всех залов бизнеса. */
  hallIds: ID[]
  minDurationMinutes?: number
  /** Потолок скидки в минорных единицах (для процента). */
  maxDiscount?: number
  validFrom?: string
  validUntil?: string
  maxUses?: number
  usedCount: number
  status: 'active' | 'disabled'
  createdAt?: string
}
