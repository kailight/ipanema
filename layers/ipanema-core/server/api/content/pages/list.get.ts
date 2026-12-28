import type { ContentPage } from '#types'
import { requireAccountBusiness } from '../../../utils/businessContext'
import { ensureHomePage, contentPageSummary, CONTENT_PAGES, CONTENT_SECTIONS } from '../../../utils/content'
import { db } from '../../../../../eve-core/server/utils/mongo/!connect'
import { sid } from '../../../utils/ids'

/**
 * Страницы публичного сайта бизнеса (ТЗ 3.6.1).
 *
 * Список тенант-специфичен: отбирается по `businessId`, поэтому страницы других
 * бизнесов и платформенные страницы eve-core сюда не попадают. Главная страница
 * создаётся при первом обращении, если её ещё нет.
 */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const businessId = sid(business._id) as string

  await ensureHomePage(businessId)

  const [pages, counts] = await Promise.all([
    db.collection(CONTENT_PAGES).find({ businessId }).sort({ weight: 1, title: 1 }).toArray() as unknown as Promise<ContentPage[]>,
    db.collection(CONTENT_SECTIONS)
      .aggregate([{ $match: { businessId } }, { $group: { _id: '$pageId', count: { $sum: 1 } } }])
      .toArray(),
  ])

  const byPage = new Map(counts.map(row => [String(row._id), Number(row.count || 0)]))
  return {
    pages: pages.map(page => contentPageSummary(page, byPage.get(String(page._id)) || 0)),
  }
})
