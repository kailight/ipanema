import { requirePublicBusiness } from '../../utils/businessContext'
import { hallSummary, publicBusiness } from '../../utils/dto'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { sid } from '../../utils/ids'

/**
 * Публичная карточка бизнеса для страницы онлайн-брони (ТЗ 3.4).
 * Отдаются все активные залы: их показывает схема здания. Признак
 * `onlineBooking` говорит, можно ли выбрать зал для онлайн-брони.
 */
export default defineIpnHandler(async (event) => {
  const business = await requirePublicBusiness(event)
  const businessId = sid(business._id) as string

  const [halls, locations] = await Promise.all([
    db.collection('halls')
      .find({ businessId, status: 'active' })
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
