import type { ID } from './ID'
import type Price, { BookingHistoryEntry } from './Price'
import type { BookingStatus, PaymentStatus, BookingSource } from './BookingStatus'

/**
 * Бронь зала. Интервал хранится в UTC; рабочие часы и тарифы трактуются в
 * таймзоне бизнеса. Пересечения одного зала физически невозможны — за счёт
 * коллекции `bookingSlots` (см. docs/data-model.md).
 */
export default interface Booking {
  _id?: ID
  businessId: ID
  hallId: ID
  locationId?: ID | null
  startsAt: string
  endsAt: string
  durationMinutes: number
  /** Аккаунт клиента или null, если бронь создал сотрудник. */
  clientId?: ID | null
  clientName?: string
  clientPhone?: string
  status: BookingStatus
  source: BookingSource
  price: Price
  paymentStatus: PaymentStatus
  paidAmount?: number
  promo?: { code: string; discount: number } | null
  /** Ссылка на регулярную серию, если бронь создана генератором. */
  seriesId?: ID | null
  comment?: string
  createdBy?: ID | null
  /** Идентификатор во внешней системе (для двусторонних интеграций). */
  externalId?: string
  /** Ключ идемпотентности входящего запроса, если бронь создана через API. */
  idempotencyKey?: string
  history?: BookingHistoryEntry[]
  createdAt?: string
  updatedAt?: string
  cancelledAt?: string
}
