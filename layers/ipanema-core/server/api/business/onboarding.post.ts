import { createBusinessWithDefaults } from '../../utils/businessSetup'
import { resolveAccountBusiness, clearBusinessCache } from '../../utils/businessContext'
import { fail } from '../../utils/errors'
import { sid } from '../../utils/ids'

/**
 * Онбординг: создание бизнеса владельцем (ТЗ 3.2).
 *
 * Один аккаунт — один бизнес в этом прототипе. Повторный вызов возвращает уже
 * созданный бизнес, чтобы кнопку нельзя было «нажать дважды» и получить два
 * тенанта с разными поддоменами.
 */
export default defineIpnHandler(async (event) => {
  const account = await requireAccount(event)
  const accountId = sid(account._id) as string

  const existing = await resolveAccountBusiness(accountId)
  if (existing) {
    return {
      business: { id: sid(existing._id), slug: existing.slug, name: existing.name, status: existing.status },
      created: false,
    }
  }

  const params = await useParams(event)
  if (!params?.name) fail('VALIDATION', { field: 'name', message: 'Укажите название зала' })

  const business = await createBusinessWithDefaults({
    accountId,
    name: params.name,
    slug: params.slug,
    timezone: params.timezone,
    currency: params.currency,
    phone: params.phone || account.phone,
    email: params.email || account.email,
    address: params.address,
    hallName: params.hallName,
    pricePerHour: params.pricePerHour,
  })

  clearBusinessCache(business.slug)

  return {
    business: { id: sid(business._id), slug: business.slug, name: business.name, status: business.status },
    created: true,
  }
})
