import type { Page } from '#eve-core/shared/types'
import { createError } from 'h3'

export default defineEventHandler(async (event) => {
  const account = await requirePermission(event as any, 'page', 'delete')
  const params = await useParams(event) as any
  if (!params._id) throw createError({ statusCode: 400, statusMessage: '_id is missing' })
  const page = await findOne<Page>('pages', { _id: params._id })
  await deleteOne('pages', { _id: params._id })

  await writeLog({
    account,
    entity: 'page',
    action: 'delete',
    data: { id: params._id, slug: page?.slug },
    pattern: 'deleted the page {slug}',
  })

  return { success: true }
})
