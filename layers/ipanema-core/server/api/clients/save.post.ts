import { ObjectId } from 'mongodb'
import { requireAccountBusiness } from '../../utils/businessContext'
import { findOrCreateClient } from '../../utils/bookingService'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { fail } from '../../utils/errors'
import { cleanText, isValidPhone, normalizePhone, sid, stringList } from '../../utils/ids'

/** Карточка клиента: имя, заметка, теги. Телефон — ключ карточки. */
export default defineIpnHandler(async (event) => {
  const { business, account } = await requireAccountBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  const phone = normalizePhone(params?.phone)
  if (!isValidPhone(phone)) fail('VALIDATION', { field: 'phone', message: 'Укажите корректный телефон' })

  const client = await findOrCreateClient({
    businessId,
    phone,
    name: cleanText(params?.name, 120),
    createdBy: sid(account._id),
  })

  const patch: Record<string, any> = {
    name: cleanText(params?.name, 120),
    note: cleanText(params?.note, 500),
    tags: stringList(params?.tags).slice(0, 20),
  }

  if (params?.id) {
    const result = await db.collection('businessClients').updateOne(
      { _id: new ObjectId(String(params.id)), businessId },
      { $set: patch },
    )
    if (!result.matchedCount) fail('VALIDATION', { field: 'id', message: 'Клиент не найден' })
    return { client: { _id: String(params.id), phone, ...patch }, saved: true }
  }

  await db.collection('businessClients').updateOne({ _id: (client as any)._id }, { $set: patch })
  return { client: { _id: sid(client._id), phone, ...patch }, saved: true }
})
