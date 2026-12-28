import type { Account } from '#eve-core/shared/types'
import type { Business } from '#types'
import { fail } from './errors'
import { normalizeSlug, slugFromHost } from './slug'

/**
 * Контекст бизнеса (тенанта) для серверного обработчика. Бизнес определяется по
 * адресу запроса, а результат кэшируется в памяти процесса на короткий TTL:
 * тенант не меняется между запросами, а ходить в Mongo на каждый запрос незачем.
 *
 * Приоритет адреса: заголовок `x-ipn-business` (API и имитация), параметр
 * `business` в query или теле (страница `/b/<slug>` на основном домене, публичные
 * формы), затем поддомен Host. Заголовок и параметр выбирают *публичный* тенант;
 * приватные ручки (`requireAccountBusiness`) дополнительно проверяют, что вошедший
 * состоит в выбранном бизнесе, — поэтому подмена адреса не даёт чужих данных.
 */
interface CacheEntry {
  business: Business | null
  at: number
}

const CACHE_TTL_MS = 15_000
const cache = new Map<string, CacheEntry>()

/** Базовый домен платформы, если он задан (`ipanema.app`). */
function baseDomain(): string | undefined {
  const base = String(process.env.BASE_DOMAIN || '').trim().toLowerCase()
  return base || undefined
}

/** Адрес бизнеса из запроса: заголовок `x-ipn-business` (для API и моков),
 * query-параметр `business` (публичные страницы в dev) или поддомен Host. */
export function businessSlugFromEvent(event: any): string | null {
  const override = getRequestHeader(event, 'x-ipn-business')
  if (override) return normalizeSlug(String(override))
  const query = getQuery(event)
  if (query?.business) return normalizeSlug(String(query.business))
  const host = getRequestHeader(event, 'host') || undefined
  return slugFromHost(host, baseDomain())
}

/** Бизнес по адресу, с кэшем. */
export async function resolveBusinessBySlug(slug: string): Promise<Business | null> {
  const cached = cache.get(slug)
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.business
  const business = (await findOne<Business>('businesses', { slug })) || null
  cache.set(slug, { business, at: Date.now() })
  return business
}

export async function resolveBusiness(event: any): Promise<Business | null> {
  let slug = businessSlugFromEvent(event)

  // Страница `/b/<slug>` живёт на основном домене, где Host адреса бизнеса не
  // содержит. GET-запросы несут его в query, а POST-запросы формы брони — в
  // теле. Тело h3 кэширует, поэтому повторное чтение в обработчике безопасно.
  const method = String(event?.method || 'GET').toUpperCase()
  if (!slug && method !== 'GET' && method !== 'HEAD') {
    const body = await readBody(event).catch(() => null)
    if (body && typeof body.business === 'string' && body.business) {
      slug = normalizeSlug(body.business)
    }
  }

  if (!slug) return null
  return resolveBusinessBySlug(slug)
}

export async function requireBusiness(event: any): Promise<Business> {
  const business = await resolveBusiness(event)
  if (!business) fail('BUSINESS_NOT_FOUND')
  return business
}

/** Бизнес, открытый для публичного бронирования. */
export async function requirePublicBusiness(event: any): Promise<Business> {
  const business = await requireBusiness(event)
  if (business.status === 'draft') fail('BUSINESS_DRAFT')
  if (business.status === 'suspended') fail('BUSINESS_DRAFT', { status: 'suspended' })
  return business
}

export function isBusinessStaff(business: Business, account: Account | undefined): boolean {
  if (!account?._id) return false
  const id = String(account._id)
  if (business.ownerAccountId && String(business.ownerAccountId) === id) return true
  return (business.staffAccountIds || []).map(String).includes(id)
}

/** Бизнес по аккаунту: владелец или сотрудник. */
export async function resolveAccountBusiness(accountId: any): Promise<Business | null> {
  const id = String(accountId)
  if (!id) return null
  return (await findOne<Business>('businesses', {
    $or: [{ ownerAccountId: id }, { staffAccountIds: id }],
  })) || null
}

/**
 * Бизнес для приватного запроса. В отличие от публичного, он выбирается по
 * аккаунту, а не по поддомену: кабинет сотрудника живёт на основном домене, и
 * Host там не содержит адреса бизнеса. Заголовок `x-ipn-business` позволяет
 * явно переключиться на другой бизнес, если аккаунт состоит в нескольких.
 */
export async function requireAccountBusiness(event: any): Promise<{ business: Business; account: Account }> {
  const account = await requireAccount(event)
  const override = getRequestHeader(event, 'x-ipn-business')
  const business = override
    ? await resolveBusinessBySlug(normalizeSlug(String(override)))
    : await resolveAccountBusiness(account._id)
  if (!business) fail('BUSINESS_NOT_FOUND')
  if (!isBusinessStaff(business, account)) fail('FORBIDDEN')
  return { business, account }
}

/** Требует, чтобы вошедший был владельцем бизнеса. */
export async function requireBusinessOwner(event: any): Promise<{ business: Business; account: Account }> {
  const { business, account } = await requireAccountBusiness(event)
  if (String(business.ownerAccountId) !== String(account._id)) fail('FORBIDDEN')
  return { business, account }
}

/** Сброс кэша — вызывается после создания/изменения бизнеса. */
export function clearBusinessCache(slug?: string): void {
  if (slug) cache.delete(slug)
  else cache.clear()
}
