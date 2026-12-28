import type { ContentPage, ContentSection } from '#types'
import { requirePublicBusiness } from '../../utils/businessContext'
import { contentSectionSummary, ensureHomePage, CONTENT_PAGES, CONTENT_SECTIONS, HOME_PAGE_SLUG } from '../../utils/content'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { sid } from '../../utils/ids'

/**
 * Публичный контент страницы бизнеса (ТЗ 3.6.1): блоки «Обложка», «О нас»,
 * «Контакты», «Галерея», FAQ. Отдаются только включённые блоки главной страницы
 * и только этого бизнеса — данные других арендаторов сюда не попадают.
 */
export default defineIpnHandler(async (event) => {
  const business = await requirePublicBusiness(event)
  const businessId = sid(business._id) as string

  const query = getQuery(event)
  const slug = String(query?.page || HOME_PAGE_SLUG).trim() || HOME_PAGE_SLUG

  const page = slug === HOME_PAGE_SLUG
    ? await ensureHomePage(businessId)
    : await db.collection(CONTENT_PAGES)
      .findOne({ businessId, slug, enabled: { $ne: false } }) as unknown as ContentPage | null

  if (!page) return { page: null, sections: [] }

  const sections = await db.collection(CONTENT_SECTIONS)
    .find({ businessId, pageId: String(page._id), enabled: { $ne: false } })
    .sort({ weight: 1, createdAt: 1 })
    .toArray() as unknown as ContentSection[]

  return {
    page: { slug: page.slug, title: page.title },
    sections: sections.map(contentSectionSummary),
  }
})
