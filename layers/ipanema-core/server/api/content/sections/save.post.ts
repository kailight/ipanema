import { ObjectId } from 'mongodb'
import type { ContentPage, ContentSection } from '#types'
import { requireAccountBusiness } from '../../../utils/businessContext'
import { contentSectionSummary, isContentSectionType, sanitizeSectionContent, CONTENT_PAGES, CONTENT_SECTIONS } from '../../../utils/content'
import { fail } from '../../../utils/errors'
import { nowIso, sid } from '../../../utils/ids'
import { db } from '../../../../../eve-core/server/utils/mongo/!connect'

/**
 * Создание и редактирование блока публичной страницы.
 *
 * Содержимое чистится по типу блока: редактор может прислать лишние поля, но в
 * базу попадут только те, что объявлены для этого типа. Для существующего блока
 * достаточно `_id` — страница берётся из самого блока, поэтому переключатель
 * «включён» или перестановка не обязаны присылать `pageId` и не затирают текст.
 */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  const has = (key: string) => params != null && Object.prototype.hasOwnProperty.call(params, key)

  // --- редактирование существующего блока ---
  if (params?._id) {
    const section = await db.collection(CONTENT_SECTIONS)
      .findOne({ _id: new ObjectId(String(params._id)), businessId }) as unknown as ContentSection | null
    if (!section) fail('VALIDATION', { field: '_id', message: 'Блок не найден' })

    const patch: Record<string, any> = { updatedAt: nowIso() }
    if (has('enabled')) patch.enabled = params.enabled !== false
    if (has('weight') && Number.isFinite(Number(params.weight))) patch.weight = Number(params.weight)
    // Содержимое перезаписываем только когда его прислали: иначе переключатель
    // «включён» или перестановка стёрли бы текст блока.
    if (has('content')) patch.content = sanitizeSectionContent(section.type, params.content)

    await db.collection(CONTENT_SECTIONS).updateOne({ _id: section._id }, { $set: patch })
    return { section: contentSectionSummary({ ...section, ...patch }), saved: true }
  }

  // --- создание нового блока ---
  const pageId = cleanId(params?.pageId)
  if (!pageId) fail('VALIDATION', { field: 'pageId', message: 'Не указана страница' })

  const page = await db.collection(CONTENT_PAGES)
    .findOne({ _id: new ObjectId(pageId), businessId }) as unknown as ContentPage | null
  if (!page) fail('VALIDATION', { field: 'pageId', message: 'Страница не найдена' })

  const type = params?.type
  if (!isContentSectionType(type)) fail('VALIDATION', { field: 'type', message: 'Неизвестный тип блока' })

  const doc: ContentSection = {
    businessId,
    pageId,
    type,
    enabled: params?.enabled !== false,
    weight: Number.isFinite(Number(params?.weight)) ? Number(params.weight) : 0,
    content: sanitizeSectionContent(type, params?.content),
    createdAt: nowIso(),
    updatedAt: nowIso(),
  } as ContentSection
  const inserted = await db.collection(CONTENT_SECTIONS).insertOne(doc as any)
  return { section: contentSectionSummary({ ...doc, _id: sid(inserted.insertedId) as any }), saved: true }
})

/** ObjectId строкой; мусор отбрасывается, чтобы Mongo не падал на неверном id. */
function cleanId(value: any): string | null {
  const id = String(value ?? '').trim()
  return /^[a-f0-9]{24}$/i.test(id) ? id : null
}
