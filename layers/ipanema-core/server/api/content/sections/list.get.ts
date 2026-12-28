import type { ContentSection } from '#types'
import { requireAccountBusiness } from '../../../utils/businessContext'
import { contentSectionSummary, CONTENT_SECTIONS } from '../../../utils/content'
import { db } from '../../../../../eve-core/server/utils/mongo/!connect'
import { sid } from '../../../utils/ids'

/**
 * Блоки страницы: список для редактора кабинета. Отбор идёт по `businessId`,
 * поэтому блоки других бизнесов и платформенные секции eve-core не видны.
 */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  const query: Record<string, any> = { businessId }
  if (params?.pageId) query.pageId = String(params.pageId)

  const sections = await db.collection(CONTENT_SECTIONS)
    .find(query)
    .sort({ weight: 1, createdAt: 1 })
    .toArray() as unknown as ContentSection[]

  return { sections: sections.map(contentSectionSummary) }
})
