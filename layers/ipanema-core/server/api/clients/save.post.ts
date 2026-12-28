import { ObjectId } from 'mongodb'
import { requireAccountBusiness } from '../../utils/businessContext'
import { findOrCreateClient } from '../../utils/bookingService'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { fail } from '../../utils/errors'
import { cleanText, isValidPhone, normalizePhone, nowIso, sid, stringList } from '../../utils/ids'

/** Карточка клиента: имя, заметка, теги. Телефон — ключ карточки. */
export default defineIpnHandler(async (event) => {
  const { business, account } = await requireAccountBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  const phone = normalizePhone(params?.phone)
  if (!isValidPhone(phone)) fail('VALIDATION', { field: 'phone', message: 'Укажите корректный телефон' })

  const patch: Record<string, any> = {
    name: cleanText(params?.name, 120),
    note: cleanText(params?.note, 500),
    tags: stringList(params?.tags).slice(0, 20),
  }

  // Правка существующей карточки: карточку ищем по `_id`, а не по телефону, иначе
  // смена номера заводила бы вторую карточку, а старая оставалась бы с прежним
  // телефоном (и ответ возвращал бы телефон, которого у карточки нет).
  if (params?.id) {
    const card = await db.collection('businessClients').findOne({
      _id: new ObjectId(String(params.id)),
      businessId,
    }) as unknown as { _id: any, phone?: string } | null
    if (!card) fail('VALIDATION', { field: 'id', message: 'Клиент не найден' })

    if (String(card.phone || '') !== phone) {
      const clash = await db.collection('businessClients').findOne({
        businessId,
        phone,
        _id: { $ne: card._id },
      })
      if (clash) fail('VALIDATION', { field: 'phone', message: 'Этот телефон уже привязан к другой карточке' })
    }

    await db.collection('businessClients').updateOne(
      { _id: card._id },
      { $set: { ...patch, phone, updatedAt: nowIso() } },
    )
    return { client: { _id: String(params.id), phone, ...patch }, saved: true }
  }

  const client = await findOrCreateClient({
    businessId,
    phone,
    name: cleanText(params?.name, 120),
    createdBy: sid(account._id),
  })

  await db.collection('businessClients').updateOne({ _id: (client as any)._id }, { $set: patch })
  return { client: { _id: sid(client._id), phone, ...patch }, saved: true }
})
