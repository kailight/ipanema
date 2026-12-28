import type { Business } from '#types'
import { resolveAccountBusiness } from '../../utils/businessContext'
import { sid } from '../../utils/ids'

/**
 * Кто вошёл и есть ли у него бизнес. Лёгкий вызов для шапки, страницы входа и
 * клиентского кабинета: полный состав данных грузят отдельные эндпоинты.
 */
export default defineIpnHandler(async (event) => {
  const account = await getSessionAccount(event)
  if (!account) return { account: null, business: null, role: null }

  const accountId = sid(account._id) as string
  const business = await resolveAccountBusiness(accountId) as Business | null

  return {
    account: stripAccountSecrets(account),
    business: business
      ? { id: sid(business._id), slug: business.slug, name: business.name, status: business.status, timezone: business.timezone, currency: business.currency }
      : null,
    role: business ? (String(business.ownerAccountId) === accountId ? 'owner' : 'staff') : null,
  }
})
