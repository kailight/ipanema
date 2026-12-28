import type { ID } from './ID'

/** Витрина журнала интеграций для страницы «Интеграции». */
export default interface EventLog {
  _id?: ID
  businessId: ID
  direction: 'out' | 'in'
  type: string
  status: string
  bookingId?: ID | null
  message?: string
  at: string
}
