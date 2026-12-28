import { randomBytes } from 'node:crypto'
import type { WebhookEventType } from '#types'
import { WEBHOOK_EVENT_TYPES } from '#types'
import { ObjectId } from 'mongodb'
import { requireAccountBusiness } from '../../utils/businessContext'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { fail } from '../../utils/errors'
import { cleanText, nowIso, sid } from '../../utils/ids'

/**
 * Создание и правка вебхук-подписки. При создании генерируется секрет для
 * подписи HMAC-SHA256; он возвращается ровно один раз.
 */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  const url = cleanText(params?.url, 500)
  if (!/^https?:\/\/[^\s]+$/i.test(url)) fail('VALIDATION', { field: 'url', message: 'Укажите адрес http(s)://…' })

  const events = (Array.isArray(params?.events) ? params.events : [])
    .map(String)
    .filter((item: string): item is WebhookEventType => (WEBHOOK_EVENT_TYPES as string[]).includes(item))
  if (!events.length) fail('VALIDATION', { field: 'events', message: 'Выберите хотя бы одно событие' })

  const doc: Record<string, any> = {
    businessId,
    url,
    events,
    status: params?.status === 'disabled' ? 'disabled' : 'active',
    updatedAt: nowIso(),
  }

  if (params?.id) {
    const subscription = await db.collection('webhookSubscriptions').findOne({ _id: new ObjectId(String(params.id)), businessId })
    if (!subscription) fail('VALIDATION', { field: 'id', message: 'Подписка не найдена' })
    await db.collection('webhookSubscriptions').updateOne({ _id: subscription._id }, { $set: doc })
    return { subscription: { _id: String(params.id), ...doc }, saved: true, secret: null }
  }

  const secret = params?.secret ? cleanText(params.secret, 120) : `whsec_${randomBytes(20).toString('hex')}`
  doc.secret = secret
  doc.createdAt = nowIso()
  const inserted = await db.collection('webhookSubscriptions').insertOne(doc)

  return {
    subscription: { _id: sid(inserted.insertedId), url, events, status: doc.status },
    saved: true,
    // Единственный раз, когда секрет покидает сервер.
    secret,
  }
})
