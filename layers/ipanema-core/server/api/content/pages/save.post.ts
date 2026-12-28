import { ObjectId } from 'mongodb'
import type { ContentPage } from '#types'
import { requireAccountBusiness } from '../../../utils/businessContext'
import { contentPageSummary, CONTENT_PAGES, HOME_PAGE_SLUG } from '../../../utils/content'
import { fail } from '../../../utils/errors'
import { cleanText, nowIso, sid } from '../../../utils/ids'
import { isValidSlug, normalizeSlug } from '../../../utils/slug'
import { db } from '../../../../../eve-core/server/utils/mongo/!connect'

/**
 * Создание и переименование страницы публичного сайта.
 *
 * Слаг страницы — часть адреса, поэтому он нормализуется и проверяется; главная
 * (`home`) не переименовывается, иначе сломается публичная страница брони.
 */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  const title = cleanText(params?.title, 120)
  if (title.length < 2) fail('VALIDATION', { field: 'title', message: 'Укажите название страницы' })

  const patch: Record<string, any> = {
    title,
    enabled: params?.enabled !== false,
    weight: Number.isFinite(Number(params?.weight)) ? Number(params.weight) : 0,
    updatedAt: nowIso(),
  }

  if (params?._id) {
    const page = await db.collection(CONTENT_PAGES)
      .findOne({ _id: new ObjectId(String(params._id)), businessId }) as unknown as ContentPage | null
    if (!page) fail('VALIDATION', { field: '_id', message: 'Страница не найдена' })

    // Слаг главной страницы трогать нельзя: по нему открывается публичная
    // страница брони. У остальных страниц адрес можно менять — с проверкой
    // уникальности внутри бизнеса.
    if (page.slug !== HOME_PAGE_SLUG && params?.slug != null) {
      const slug = normalizeSlug(params.slug || page.slug)
      if (!isValidSlug(slug)) fail('VALIDATION', { field: 'slug', message: 'Адрес страницы содержит недопустимые символы' })
      if (slug !== page.slug) {
        const taken = await db.collection(CONTENT_PAGES).findOne({ businessId, slug, _id: { $ne: page._id } })
        if (taken) fail('SLUG_TAKEN', { slug })
        patch.slug = slug
      }
    }

    await db.collection(CONTENT_PAGES).updateOne({ _id: page._id }, { $set: patch })
    return { page: contentPageSummary({ ...page, ...patch }), saved: true }
  }

  const slug = normalizeSlug(params?.slug || title)
  if (!isValidSlug(slug)) fail('VALIDATION', { field: 'slug', message: 'Адрес страницы содержит недопустимые символы' })
  const taken = await db.collection(CONTENT_PAGES).findOne({ businessId, slug })
  if (taken) fail('SLUG_TAKEN', { slug })

  const doc: ContentPage = {
    businessId,
    slug,
    ...patch,
    createdAt: nowIso(),
  } as ContentPage
  const inserted = await db.collection(CONTENT_PAGES).insertOne(doc as any)
  return { page: contentPageSummary({ ...doc, _id: sid(inserted.insertedId) as any }), saved: true }
})
