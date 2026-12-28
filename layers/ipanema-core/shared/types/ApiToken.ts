import type { ID } from './ID'

/** Токен внешней системы: ограничен одним бизнесом (ТЗ 3.5). */
export default interface ApiToken {
  _id?: ID
  businessId: ID
  name: string
  /** Хеш токена; сам токен показывается один раз при создании. */
  tokenHash: string
  /** Первые символы токена для опознания в списке. */
  prefix: string
  status: 'active' | 'revoked'
  lastUsedAt?: string
  createdAt?: string
  createdBy?: ID | null
}
