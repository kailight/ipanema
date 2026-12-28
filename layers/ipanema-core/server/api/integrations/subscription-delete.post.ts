import { ObjectId } from 'mongodb'
import { requireAccountBusiness } from '../../utils/businessContext'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { fail } from '../../utils/errors'
import { sid } from '../../utils/ids'

/** Удаление подписки и её незавершённых задач доставки. */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  if (!params?.id) fail('VALIDATION', { field: 'id', message: 'Не указана подписка' })
  const subscriptionId = String(params.id)

  const result = await db.collection('webhookSubscriptions').deleteOne({
    _id: new ObjectId(subscriptionId),
    businessId,
  })
  if (!result.deletedCount) fail('VALIDATION', { field: 'id', message: 'Подписка не найдена' })

  await db.collection('outboundEvents').deleteMany({ businessId, subscriptionId, status: { $in: ['pending', 'failed'] } })
  return { deleted: true }
})
