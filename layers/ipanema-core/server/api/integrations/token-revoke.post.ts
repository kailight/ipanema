import { ObjectId } from 'mongodb'
import { requireAccountBusiness } from '../../utils/businessContext'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { fail } from '../../utils/errors'
import { nowIso, sid } from '../../utils/ids'

/** Отзыв токена: он перестаёт проходить авторизацию, но остаётся в истории. */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const params = await useParams(event)

  if (!params?.id) fail('VALIDATION', { field: 'id', message: 'Не указан токен' })
  const result = await db.collection('apiTokens').updateOne(
    { _id: new ObjectId(String(params.id)), businessId: sid(business._id) },
    { $set: { status: 'revoked', revokedAt: nowIso() } },
  )
  if (!result.matchedCount) fail('VALIDATION', { field: 'id', message: 'Токен не найден' })

  return { revoked: true }
})
