import { ObjectId } from 'mongodb'
import { requireAccountBusiness } from '../../utils/businessContext'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { fail } from '../../utils/errors'
import { sid } from '../../utils/ids'

/** Удаление тарифного правила. Существующие брони не пересчитываются. */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const params = await useParams(event)

  if (!params?.id) fail('VALIDATION', { field: 'id', message: 'Не указан тариф' })
  const result = await db.collection('tariffs').deleteOne({
    _id: new ObjectId(String(params.id)),
    businessId: sid(business._id),
  })
  if (!result.deletedCount) fail('VALIDATION', { field: 'id', message: 'Тариф не найден' })

  return { deleted: true }
})
