import { createHmac, timingSafeEqual } from 'node:crypto'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { cleanText, nowIso, sid } from '../../utils/ids'

/**
 * Приёмник вебхуков «внешней системы» — страница-имитация amoCRM (ТЗ 3.5).
 *
 * Настоящая CRM принимала бы событие у себя на сервере. Здесь приёмником
 * выступает это же приложение, поэтому доставка проверяется честно:
 *
 * 1. подпись. Тело сверяется с `x-ipn-signature` (`sha256=HMAC-SHA256(тело,
 *    секрет подписки)`) по каждому активному секрету: секрет неизвестен
 *    отправителю события, поэтому подделанный запрос не пройдёт — 401;
 * 2. идемпотентность. Уникальный индекс `mockDeliveries {businessId, eventId}`
 *    отсекает повторную доставку того же события: ретрай отправителя не создаёт
 *    дубль в журнале.
 *
 * Ответ 200 — «принято»; иначе отправитель повторит доставку по своему графику.
 */
export default defineEventHandler(async (event) => {
  const raw = String((await readRawBody(event, 'utf8')) || '')
  const signature = String(getRequestHeader(event, 'x-ipn-signature') || '')

  const subscriptions = await db.collection('webhookSubscriptions')
    .find({ status: 'active' })
    .toArray()

  const matched = subscriptions.find((subscription: any) => (
    signatureMatches(String(subscription.secret || ''), raw, signature)
  ))

  if (!matched) {
    setResponseStatus(event, 401)
    return { received: false, error: 'Подпись не совпала' }
  }

  let body: any = {}
  try {
    body = raw ? JSON.parse(raw) : {}
  } catch {
    setResponseStatus(event, 400)
    return { received: false, error: 'Тело не является JSON' }
  }

  const businessId = sid(matched.businessId) as string
  const eventId = cleanText(body?.id || getRequestHeader(event, 'x-ipn-delivery'), 140)
    || `evt_${Date.now()}`
  const type = cleanText(body?.type || getRequestHeader(event, 'x-ipn-event'), 60) || 'unknown'

  try {
    await db.collection('mockDeliveries').insertOne({
      businessId,
      eventId,
      type,
      subscriptionId: sid(matched._id),
      bookingId: body?.booking?.id ? String(body.booking.id) : null,
      valid: true,
      signature,
      duplicates: 0,
      body: raw,
      receivedAt: nowIso(),
    })
    return { received: true, duplicate: false, eventId }
  } catch (error: any) {
    if (error?.code !== 11000) throw error
    // Событие уже принимали: ретрай отправителя, отвечаем «принято» без нового.
    await db.collection('mockDeliveries').updateOne(
      { businessId, eventId },
      { $inc: { duplicates: 1 }, $set: { lastReceivedAt: nowIso() } },
    )
    return { received: true, duplicate: true, eventId }
  }
})

/** Сравнение подписей без утечки времени: длину проверяем отдельно. */
function signatureMatches(secret: string, raw: string, signature: string): boolean {
  if (!secret || !signature) return false
  const expected = `sha256=${createHmac('sha256', secret).update(raw).digest('hex')}`
  const left = Buffer.from(expected)
  const right = Buffer.from(signature)
  if (left.length !== right.length) return false
  return timingSafeEqual(left, right)
}
