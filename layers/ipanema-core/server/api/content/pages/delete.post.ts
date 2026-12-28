import { ObjectId } from 'mongodb'
import type { ContentPage } from '#types'
import { requireAccountBusiness } from '../../../utils/businessContext'
import { CONTENT_PAGES, CONTENT_SECTIONS, HOME_PAGE_SLUG } from '../../../utils/content'
import { fail } from '../../../utils/errors'
import { sid } from '../../../utils/ids'
import { db } from '../../../../../eve-core/server/utils/mongo/!connect'

/**
 * Удаление страницы публичного сайта вместе с её блоками.
 *
 * Главную страницу (`home`) удалить нельзя: на ней живёт форма брони, и без неё
 * публичный адрес бизнеса перестанет работать.
 */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  if (!params?._id) fail('VALIDATION', { field: '_id', message: 'Не указана страница' })

  const page = await db.collection(CONTENT_PAGES)
    .findOne({ _id: new ObjectId(String(params._id)), businessId }) as unknown as ContentPage | null
  if (!page) fail('VALIDATION', { field: '_id', message: 'Страница не найдена' })
  if (page.slug === HOME_PAGE_SLUG) fail('VALIDATION', { field: '_id', message: 'Главную страницу нельзя удалить' })

  const pageId = String(page._id)
  await db.collection(CONTENT_SECTIONS).deleteMany({ businessId, pageId })
  await db.collection(CONTENT_PAGES).deleteOne({ _id: page._id })
  return { deleted: true }
})
