import type { ApiToken } from '#types'
import { requireAccountBusiness } from '../../utils/businessContext'
import { apiTokenSummary } from '../../utils/apiTokens'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { sid } from '../../utils/ids'

/** Список токенов доступа к API (ТЗ 3.5): только метаданные, без хеша. */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const tokens = await db.collection('apiTokens')
    .find({ businessId: sid(business._id), status: 'active' })
    .sort({ createdAt: -1 })
    .toArray() as unknown as ApiToken[]

  return { tokens: tokens.map(apiTokenSummary) }
})
