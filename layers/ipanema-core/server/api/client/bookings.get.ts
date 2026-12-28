import type { Booking, Business } from '#types'
import { ObjectId } from 'mongodb'
import { bookingListItem } from '../../utils/dto'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { normalizeSlug } from '../../utils/slug'
import { sid } from '../../utils/ids'

/**
 * Кабинет клиента: брони, найденные по телефону аккаунта или по привязанным
 * карточкам клиента. Без параметра `business` отдаём брони во всех бизнесах, где
 * клиент есть (нужно основному домену, чтобы понять, на какой поддомен вести
 * клиента). С `?business=<slug>` выборка сужается до одного бизнеса — так кабинет
 * на поддомене показывает только брони этого бизнеса (ТЗ 3.4, изоляция тенанта).
 */
export default defineIpnHandler(async (event) => {
  const account = await requireAccount(event)
  const accountId = sid(account._id) as string
  const phone = String(account.phone || '')

  const query = getQuery(event)
  const businessSlug = query?.business ? normalizeSlug(String(query.business)) : ''
  const scopedBusiness = businessSlug ? await resolveBusinessBySlug(businessSlug) : null
  const scopedBusinessId = scopedBusiness ? sid(scopedBusiness._id) as string : ''

  const cardFilter: Record<string, any> = { $or: [{ accountId }, ...(phone ? [{ phone }] : [])] }
  if (scopedBusinessId) cardFilter.businessId = scopedBusinessId

  const clientCards = await db.collection('businessClients').find(cardFilter).toArray()

  const clientIds = clientCards.map(card => sid(card._id)).filter(Boolean) as string[]
  const businessIds = scopedBusinessId
    ? [scopedBusinessId]
    : [...new Set(clientCards.map(card => String(card.businessId)).filter(Boolean))]
  // `businesses._id` — ObjectId, а `businessId` в карточках клиента хранится
  // строкой, поэтому для выборки бизнесов строки приводим к ObjectId.
  const businessObjectIds = businessIds
    .filter(id => ObjectId.isValid(id))
    .map(id => new ObjectId(id))

  const or: Record<string, any>[] = []
  if (clientIds.length) or.push({ clientId: { $in: clientIds } })
  if (phone) or.push({ clientPhone: phone })
  if (!or.length) return { bookings: [], businesses: [] }

  const bookingQuery: Record<string, any> = { $or: or }
  if (scopedBusinessId) bookingQuery.businessId = scopedBusinessId

  const bookings = await db.collection('bookings')
    .find(bookingQuery)
    .sort({ startsAt: -1 })
    .limit(200)
    .toArray() as unknown as Booking[]

  const [businesses, halls] = await Promise.all([
    businessObjectIds.length
      ? db.collection('businesses').find({ _id: { $in: businessObjectIds } }).toArray() as unknown as Promise<Business[]>
      : Promise.resolve([] as Business[]),
    hallsFor(bookings),
  ])
  const byId = new Map(businesses.map(business => [sid(business._id) as string, business]))

  return {
    bookings: bookings.map(booking => {
      const business = byId.get(String(booking.businessId))
      const hall = halls.get(sid(booking.hallId) as string)
      return {
        ...bookingListItem(booking, hall?.name),
        hallColor: hall?.color || '',
        businessId: String(booking.businessId),
        business: business
          ? {
              slug: business.slug,
              name: business.name,
              currency: business.currency,
              cancelBeforeHours: Number(business.bookingSettings?.cancelBeforeHours || 0),
            }
          : null,
      }
    }),
    businesses: businesses.map(business => ({ id: sid(business._id), slug: business.slug, name: business.name })),
  }
})

/** Названия и цвета залов для показа в списке броней. */
async function hallsFor(bookings: Booking[]): Promise<Map<string, { name: string, color: string }>> {
  const ids = [...new Set(bookings.map(booking => sid(booking.hallId)).filter(Boolean) as string[])]
    .filter(id => ObjectId.isValid(id))
    .map(id => new ObjectId(id))
  if (!ids.length) return new Map()
  const halls = await db.collection('halls').find({ _id: { $in: ids } }).toArray()
  return new Map(halls.map(hall => [sid(hall._id) as string, { name: String(hall.name || ''), color: String(hall.color || '') }]))
}
