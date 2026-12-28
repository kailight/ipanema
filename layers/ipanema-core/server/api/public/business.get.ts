import { requirePublicBusiness } from '../../utils/businessContext'
import { hallSummary, publicBusiness } from '../../utils/dto'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { sid } from '../../utils/ids'

/**
 * Публичная карточка бизнеса для страницы онлайн-брони (ТЗ 3.4).
 * Отдаются только залы, открытые для онлайн-брони.
 */
export default defineIpnHandler(async (event) => {
  const business = await requirePublicBusiness(event)
  const businessId = sid(business._id) as string

  const [halls, locations] = await Promise.all([
    db.collection('halls')
      .find({ businessId, status: 'active', onlineBooking: true })
      .sort({ name: 1 })
      .toArray(),
    db.collection('locations').find({ businessId }).sort({ name: 1 }).toArray(),
  ])

  return {
    business: publicBusiness(business),
    halls: halls.map(hallSummary),
    locations: locations.map(location => ({
      id: sid(location._id),
      name: location.name,
      address: location.address || '',
    })),
  }
})
