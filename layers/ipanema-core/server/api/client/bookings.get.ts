import type { Booking, Business } from '#types'
import { ObjectId } from 'mongodb'
import { bookingListItem } from '../../utils/dto'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { sid } from '../../utils/ids'

/**
 * Кабинет клиента: все брони, найденные по телефону аккаунта или по
 * привязанным карточкам клиента в разных бизнесах. Один клиент может
 * забронировать залы у нескольких владельцев — кабинет собирает их вместе.
 */
export default defineIpnHandler(async (event) => {
  const account = await requireAccount(event)
  const accountId = sid(account._id) as string
  const phone = String(account.phone || '')

  const clientCards = await db.collection('businessClients')
    .find({ $or: [{ accountId }, ...(phone ? [{ phone }] : [])] })
    .toArray()

  const clientIds = clientCards.map(card => sid(card._id)).filter(Boolean) as string[]
  const businessIds = [...new Set(clientCards.map(card => String(card.businessId)).filter(Boolean))]
  // `businesses._id` — ObjectId, а `businessId` в карточках клиента хранится
  // строкой, поэтому для выборки бизнесов приводим ключи к ObjectId.
  const businessObjectIds = businessIds
    .filter(id => ObjectId.isValid(id))
    .map(id => new ObjectId(id))

  const or: Record<string, any>[] = []
  if (clientIds.length) or.push({ clientId: { $in: clientIds } })
  if (phone) or.push({ clientPhone: phone })
  if (!or.length) return { bookings: [], businesses: [] }

  const bookings = await db.collection('bookings')
    .find({ $or: or })
    .sort({ startsAt: -1 })
    .limit(200)
    .toArray() as unknown as Booking[]

  const businesses = businessObjectIds.length
    ? await db.collection('businesses').find({ _id: { $in: businessObjectIds } }).toArray() as unknown as Business[]
    : []
  const byId = new Map(businesses.map(business => [sid(business._id) as string, business]))

  return {
    bookings: bookings.map(booking => {
      const business = byId.get(String(booking.businessId))
      return {
        ...bookingListItem(booking),
        businessId: String(booking.businessId),
        business: business ? { slug: business.slug, name: business.name, currency: business.currency } : null,
      }
    }),
    businesses: businesses.map(business => ({ id: sid(business._id), slug: business.slug, name: business.name })),
  }
})
