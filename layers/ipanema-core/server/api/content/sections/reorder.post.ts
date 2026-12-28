import { ObjectId } from 'mongodb'
import type { ContentPage, ContentSection } from '#types'
import { requireAccountBusiness } from '../../../utils/businessContext'
import { contentSectionSummary, CONTENT_PAGES, CONTENT_SECTIONS } from '../../../utils/content'
import { fail } from '../../../utils/errors'
import { nowIso, sid } from '../../../utils/ids'
import { db } from '../../../../../eve-core/server/utils/mongo/!connect'

/**
 * Перестановка блоков страницы: редактор присылает их id в нужном порядке, а
 * сервер записывает `weight` по позиции. Проверяются и страница, и каждый блок —
 * чтобы чужими id нельзя было затронуть блоки другого бизнеса.
 */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  const pageId = String(params?.pageId || '').trim()
  if (!/^[a-f0-9]{24}$/i.test(pageId)) fail('VALIDATION', { field: 'pageId', message: 'Не указана страница' })

  const page = await db.collection(CONTENT_PAGES)
    .findOne({ _id: new ObjectId(pageId), businessId }) as unknown as ContentPage | null
  if (!page) fail('VALIDATION', { field: 'pageId', message: 'Страница не найдена' })

  const ids: string[] = Array.isArray(params?.ids)
    ? params.ids.map((value: any) => String(value)).filter(id => /^[a-f0-9]{24}$/i.test(id))
    : []
  if (!ids.length) fail('VALIDATION', { field: 'ids', message: 'Не передан порядок блоков' })

  const now = nowIso()
  await Promise.all(ids.map((id, index) =>
    db.collection(CONTENT_SECTIONS).updateOne(
      { _id: new ObjectId(id), businessId, pageId: String(page._id) },
      { $set: { weight: index, updatedAt: now } },
    )))

  const sections = await db.collection(CONTENT_SECTIONS)
    .find({ businessId, pageId: String(page._id) })
    .sort({ weight: 1, createdAt: 1 })
    .toArray() as unknown as ContentSection[]

  return { sections: sections.map(contentSectionSummary), reordered: true }
})
