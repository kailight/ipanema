import { ObjectId } from 'mongodb'
import { requireAccountBusiness } from '../../utils/businessContext'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { fail } from '../../utils/errors'
import { sid } from '../../utils/ids'

/** Удаление площадки: запрещено, пока на неё ссылается хотя бы один зал. */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  if (!params?.id) fail('VALIDATION', { field: 'id', message: 'Не указана площадка' })
  const locationId = new ObjectId(String(params.id))

  const halls = await db.collection('halls').countDocuments({ businessId, locationId: String(params.id) })
  if (halls) fail('VALIDATION', { message: `На площадке ${halls} зал(ов) — сначала перенесите их` })

  const result = await db.collection('locations').deleteOne({ _id: locationId, businessId })
  if (!result.deletedCount) fail('VALIDATION', { field: 'id', message: 'Площадка не найдена' })

  return { deleted: true }
})
