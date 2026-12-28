import type { Page } from '#eve-core/shared/types'
import contentAppId from '../../utils/contentAppId'

export default defineEventHandler(async (event) => {
  const appId = contentAppId()
  const pages = await findMany<Page>('pages', { Source: appId })
  return { pages: pages || [] }
})
