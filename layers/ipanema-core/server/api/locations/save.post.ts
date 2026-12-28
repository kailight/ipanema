import { ObjectId } from 'mongodb'
import { requireAccountBusiness } from '../../utils/businessContext'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { fail } from '../../utils/errors'
import { cleanText, nowIso, sid } from '../../utils/ids'

/** Создание и правка площадки; залы ссылаются на неё `locationId`. */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  const name = cleanText(params?.name, 120)
  if (name.length < 2) fail('VALIDATION', { field: 'name', message: 'Укажите название площадки' })

  const doc: Record<string, any> = {
    businessId,
    name,
    address: cleanText(params?.address, 200),
    timezone: cleanText(params?.timezone, 60) || business.timezone,
  }

  if (params?.id) {
    const result = await db.collection('locations').updateOne(
      { _id: new ObjectId(String(params.id)), businessId },
      { $set: { ...doc, updatedAt: nowIso() } },
    )
    if (!result.matchedCount) fail('VALIDATION', { field: 'id', message: 'Площадка не найдена' })
    return { location: { _id: String(params.id), ...doc }, saved: true }
  }

  doc.createdAt = nowIso()
  const inserted = await db.collection('locations').insertOne(doc)
  return { location: { _id: sid(inserted.insertedId), ...doc }, saved: true }
})
