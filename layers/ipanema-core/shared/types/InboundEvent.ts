import type { ID } from './ID'

/**
 * Входящее событие внешней системы. `externalId` уникален в рамках бизнеса:
 * повторный вебхук не выполняется второй раз, а возвращает сохранённый результат.
 */
export default interface InboundEvent {
  _id?: ID
  businessId: ID
  source: 'amo' | 'api'
  /** Ключ идемпотентности от внешней системы. */
  externalId: string
  type: string
  payload: Record<string, any>
  status: 'processed' | 'rejected' | 'failed'
  result?: Record<string, any>
  receivedAt: string
  processedAt?: string
}
