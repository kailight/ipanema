import { requireAccountBusiness } from '../../utils/businessContext'
import { hallSummary } from '../../utils/dto'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { sid } from '../../utils/ids'

/** Залы бизнеса вместе с числом будущих броней — для карточек и селекторов. */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const businessId = sid(business._id) as string

  const halls = await db.collection('halls')
    .find({ businessId, status: { $ne: 'removed' } })
    .sort({ name: 1 })
    .toArray()

  return { halls: halls.map(hallSummary) }
})
