import { requireAccountBusiness } from '../../utils/businessContext'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { sid } from '../../utils/ids'

/** Очистка журнала имитации: принятые вебхуки удаляются, подписка остаётся. */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const businessId = sid(business._id) as string

  const result = await db.collection('mockDeliveries').deleteMany({ businessId })
  return { deleted: result.deletedCount }
})
