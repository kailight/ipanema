import { ObjectId } from 'mongodb'
import type { ContentSection } from '#types'
import { requireAccountBusiness } from '../../../utils/businessContext'
import { CONTENT_SECTIONS } from '../../../utils/content'
import { fail } from '../../../utils/errors'
import { sid } from '../../../utils/ids'
import { db } from '../../../../../eve-core/server/utils/mongo/!connect'

/**
 * Удаление блока публичной страницы. Блок ищется вместе с `businessId`, поэтому
 * чужим id удалить чужой блок нельзя.
 */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  const id = String(params?._id || '').trim()
  if (!/^[a-f0-9]{24}$/i.test(id)) fail('VALIDATION', { field: '_id', message: 'Не указан блок' })

  const section = await db.collection(CONTENT_SECTIONS)
    .findOne({ _id: new ObjectId(id), businessId }) as unknown as ContentSection | null
  if (!section) fail('VALIDATION', { field: '_id', message: 'Блок не найден' })

  await db.collection(CONTENT_SECTIONS).deleteOne({ _id: section._id })
  return { deleted: true }
})
