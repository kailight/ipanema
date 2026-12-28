import { ObjectId } from 'mongodb'
import { requireAccountBusiness } from '../../utils/businessContext'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { fail } from '../../utils/errors'
import { sid } from '../../utils/ids'

/** Удаление промокода. Уже применённые скидки на бронях не меняются. */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const params = await useParams(event)

  if (!params?.id) fail('VALIDATION', { field: 'id', message: 'Не указан промокод' })
  const result = await db.collection('promocodes').deleteOne({
    _id: new ObjectId(String(params.id)),
    businessId: sid(business._id),
  })
  if (!result.deletedCount) fail('VALIDATION', { field: 'id', message: 'Промокод не найден' })

  return { deleted: true }
})
