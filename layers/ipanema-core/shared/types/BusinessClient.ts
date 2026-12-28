import type { ID } from './ID'

/**
 * Карточка клиента внутри бизнеса. Аккаунт один на платформу, а карточки
 * независимы: клиент бронирует в разных компаниях, компании не видят лишнего.
 */
export default interface BusinessClient {
  _id?: ID
  businessId: ID
  /** Аккаунт платформы, если клиент регистрировался сам. */
  accountId?: ID | null
  phone: string
  name?: string
  note?: string
  tags: string[]
  visitsCount: number
  lastVisitAt?: string
  createdAt?: string
  createdBy?: ID | null
}
