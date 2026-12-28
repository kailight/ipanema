import { createHash, randomBytes } from 'node:crypto'
import { ObjectId } from 'mongodb'
import type { ApiToken, Business } from '#types'
import { db } from '../../../eve-core/server/utils/mongo/!connect'
import { fail } from './errors'
import { nowIso, sid } from './ids'

/**
 * Токены доступа к API и вебхукам (ТЗ 3.5).
 *
 * Токен показывается один раз при создании; в базе лежит только его хеш и
 * короткий префикс — так его можно узнать в списке, но не восстановить.
 * Авторизация внешнего запроса: заголовок `Authorization: Bearer <токен>` либо
 * `x-ipn-token`. Бизнес определяется самим токеном, а не телом запроса, поэтому
 * внешняя система не может обратиться к чужому тенанту.
 */

const COLLECTION = 'apiTokens'

export function hashApiToken(token: string): string {
  return createHash('sha256').update(`${token}:ipanema-api`).digest('hex')
}

export function generateApiToken(): { token: string; prefix: string; tokenHash: string } {
  const secret = randomBytes(24).toString('hex')
  const token = `ipn_${secret}`
  return { token, prefix: token.slice(0, 12), tokenHash: hashApiToken(token) }
}

function tokenFromEvent(event: any): string | null {
  const header = String(getRequestHeader(event, 'authorization') || '')
  if (header.toLowerCase().startsWith('bearer ')) return header.slice(7).trim()
  const direct = getRequestHeader(event, 'x-ipn-token')
  return direct ? String(direct).trim() : null
}

export interface ApiAuthContext {
  business: Business
  token: ApiToken
}

/** Проверяет токен и возвращает бизнес. Бросает `NOT_AUTHORIZED`. */
export async function requireApiBusiness(event: any): Promise<ApiAuthContext> {
  const token = tokenFromEvent(event)
  if (!token) fail('NOT_AUTHORIZED')

  const record = await db.collection(COLLECTION).findOne({
    tokenHash: hashApiToken(token),
    status: 'active',
  }) as unknown as ApiToken | null
  if (!record) fail('NOT_AUTHORIZED')

  // `record.businessId` — доменная ссылка (строка), а `businesses._id` — ObjectId.
  const business = await db.collection('businesses').findOne({ _id: new ObjectId(String(record.businessId)) }) as unknown as Business | null
  if (!business) fail('NOT_AUTHORIZED')
  // Токен работает только у активного бизнеса: у `draft` (регистрация не
  // завершена) и `suspended` доступа к API нет.
  if (business.status !== 'active') fail('FORBIDDEN')

  await db.collection(COLLECTION).updateOne({ _id: record._id }, { $set: { lastUsedAt: nowIso() } })

  return { business, token: { ...record, lastUsedAt: nowIso() } }
}

/** Метаданные токена для списка в дашборде: без хеша. */
export function apiTokenSummary(token: ApiToken) {
  return {
    _id: sid(token._id),
    name: token.name,
    prefix: token.prefix,
    status: token.status,
    lastUsedAt: token.lastUsedAt || null,
    createdAt: token.createdAt || null,
  }
}
