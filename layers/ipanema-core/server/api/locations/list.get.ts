import { requireAccountBusiness } from '../../utils/businessContext'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { sid } from '../../utils/ids'

/** Площадки бизнеса (ТЗ 3.6.5). */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const locations = await db.collection('locations')
    .find({ businessId: sid(business._id) })
    .sort({ name: 1 })
    .toArray()

  return {
    locations: locations.map(location => ({
      _id: sid(location._id),
      name: location.name,
      address: location.address || '',
      timezone: location.timezone || business.timezone,
    })),
  }
})
