import { requireAccountBusiness } from '../../utils/businessContext'
import { hallSummary, publicBusiness } from '../../utils/dto'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { sid } from '../../utils/ids'

/**
 * Состояние кабинета: бизнес, роль и счётчики для шапки и бокового меню.
 * Тяжёлые списки грузят страницы по отдельности.
 */
export default defineIpnHandler(async (event) => {
  const { business, account } = await requireAccountBusiness(event)
  const businessId = sid(business._id) as string

  const [halls, locations, tariffs, bookingsUpcoming, clients, pendingEvents] = await Promise.all([
    db.collection('halls').countDocuments({ businessId, status: 'active' }),
    db.collection('locations').countDocuments({ businessId }),
    db.collection('tariffs').countDocuments({ businessId }),
    db.collection('bookings').countDocuments({ businessId, startsAt: { $gte: new Date().toISOString() }, status: { $nin: ['cancelled'] } }),
    db.collection('businessClients').countDocuments({ businessId }),
    db.collection('outboundEvents').countDocuments({ businessId, status: 'pending' }),
  ])

  return {
    account: stripAccountSecrets(account),
    business: publicBusiness(business),
    role: String(business.ownerAccountId) === sid(account._id) ? 'owner' : 'staff',
    counts: { halls, locations, tariffs, bookingsUpcoming, clients, pendingEvents },
  }
})
