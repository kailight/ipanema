import type { Page } from '#eve-core/shared/types'
import { createError } from 'h3'

export default defineEventHandler(async (event) => {
  const account = await requirePermission(event as any, 'page', 'edit')
  const params = await useParams(event) as any
  const page = params.page as Page
  if (!page?._id) throw createError({ statusCode: 400, statusMessage: 'page._id is missing' })
  const foundPage = await findOne<Page>('pages', { _id: page._id })
  if (!foundPage) throw createError({ statusCode: 404, statusMessage: 'Page not found' })
  await updateOne<Page>('pages', page as any)

  await writeLog({
    account,
    entity: 'page',
    action: 'edit',
    data: { id: page._id, slug: page.slug || foundPage.slug },
    pattern: 'edited the page {slug}',
  })

  return { success: true, page }
})
