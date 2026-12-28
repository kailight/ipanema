import { requireAccountBusiness } from '../../utils/businessContext'
import { generateApiToken } from '../../utils/apiTokens'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { fail } from '../../utils/errors'
import { cleanText, nowIso, sid } from '../../utils/ids'

/**
 * Выпуск токена доступа к API. Сам токен показывается один раз: в базе
 * остаётся только его хеш, поэтому восстановить значение нельзя.
 */
export default defineIpnHandler(async (event) => {
  const { business, account } = await requireAccountBusiness(event)
  const params = await useParams(event)

  const name = cleanText(params?.name, 80) || 'Внешняя система'
  if (name.length < 2) fail('VALIDATION', { field: 'name', message: 'Укажите название токена' })

  const { token, prefix, tokenHash } = generateApiToken()
  await db.collection('apiTokens').insertOne({
    businessId: sid(business._id),
    name,
    tokenHash,
    prefix,
    status: 'active',
    createdAt: nowIso(),
    createdBy: sid(account._id),
  })

  return { token, prefix, name }
})
