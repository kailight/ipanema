import type { Page } from '#eve-core/shared/types'
import { createError } from 'h3'
import contentAppId from '../../utils/contentAppId'

export default defineEventHandler(async (event) => {
  const account = await requirePermission(event as any, 'page', 'create')
  const appId = contentAppId()
  const pageDefaults: Page = {
    Source: appId,
    slug: 'new-page-' + Date.now(),
    title: { en: 'New Page', es: 'Nueva Pagina' },
    enabled: false,
    weight: 0,
    indexable: true,
  } as any
  const page = await createOne<Page>('pages', pageDefaults as any)

  await writeLog({
    account,
    entity: 'page',
    action: 'create',
    data: { id: page?._id, slug: page?.slug, Source: page?.Source },
    pattern: 'created the page {slug}',
  })

  return { success: true, page }
})
