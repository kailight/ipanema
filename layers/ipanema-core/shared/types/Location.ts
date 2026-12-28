import type { ID } from './ID'

/** Локация бизнеса (ТЗ 3.6.5): один адрес, свои залы. */
export default interface Location {
  _id?: ID
  businessId: ID
  name: string
  address?: string
  /** Если задана — переопределяет таймзону бизнеса для своих залов. */
  timezone?: string
  createdAt?: string
}
