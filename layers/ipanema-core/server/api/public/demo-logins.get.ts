import { ObjectId } from 'mongodb'
import type { Account } from '#eve-core/shared/types'
import type { Business, BusinessClient } from '#types'
import { businessSlugFromEvent } from '../../utils/businessContext'
import { FIXED_OTP_CODE } from '../../utils/otp'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { normalizeSlug } from '../../utils/slug'
import { sid } from '../../utils/ids'

/** Роли аккаунтов eve-core → подписи подсказки. */
const STAFF_LABELS: Record<string, string> = {
  admin: 'владелец',
  manager: 'сотрудник',
}

/**
 * Демо-доступы для подсказки на странице входа (ТЗ 3.1): сотрудники бизнеса и
 * клиенты с наибольшим числом броней — телефоны берутся из базы, а не из
 * захардкоженного списка, поэтому после пересева список остаётся верным.
 *
 * Ручка живёт только пока включён фиксированный демо-код и не в проде: в боевом
 * развёртывании телефоны клиентов публично не отдаются (страница покажет
 * статический список из сида).
 */
export default defineIpnHandler(async (event) => {
  const demoEnabled = Boolean(FIXED_OTP_CODE) && String(useRuntimeConfig().public.env.MODE) !== 'prod'
  if (!demoEnabled) return { code: null, staff: [], clients: [] }

  const query = getQuery(event)
  const slug = normalizeSlug(String(query.business || businessSlugFromEvent(event) || 'example'))
  const business = await db.collection('businesses').findOne({ slug }) as unknown as Business | null
  if (!business) return { code: null, staff: [], clients: [] }

  const businessId = sid(business._id) as string

  const accountIds = [business.ownerAccountId, ...(business.staffAccountIds || [])]
    .filter(Boolean)
    .map(String)
    .filter(id => ObjectId.isValid(id))
  const staffAccounts = accountIds.length
    ? await db.collection('accounts')
      .find({ _id: { $in: accountIds.map(id => new ObjectId(id)) } })
      .toArray() as unknown as Account[]
    : []

  const staff = staffAccounts
    .map(account => ({
      label: STAFF_LABELS[String(account.role || '')] || 'сотрудник',
      phone: String(account.phone || ''),
      name: [account.firstName, account.lastName].filter(Boolean).join(' ') || 'Сотрудник',
      staff: true,
    }))
    .filter(item => item.phone)

  // Клиенты — по числу броней в этом бизнесе (отменённые не считаем).
  const cards = await db.collection('businessClients')
    .find({ businessId })
    .toArray() as unknown as BusinessClient[]
  const counts = new Map<string, number>()
  if (cards.length) {
    const bookings = await db.collection('bookings')
      .find(
        { businessId, clientId: { $in: cards.map(card => sid(card._id) as string) }, status: { $ne: 'cancelled' } },
        { projection: { clientId: 1 } },
      )
      .toArray()
    for (const booking of bookings) {
      const key = String(booking.clientId)
      counts.set(key, (counts.get(key) || 0) + 1)
    }
  }

  const clients = cards
    .map(card => ({ card, count: counts.get(sid(card._id) as string) || 0 }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
    .map((item, index) => ({
      label: `клиент#${index + 1}`,
      phone: String(item.card.phone || ''),
      name: item.card.name || 'Клиент',
      staff: false,
      bookings: item.count,
    }))
    .filter(item => item.phone)

  return { code: FIXED_OTP_CODE, staff, clients }
})
