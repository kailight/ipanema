import { requireAccountBusiness } from '../../utils/businessContext'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { cleanText, nowIso, sid } from '../../utils/ids'
import { fail } from '../../utils/errors'

/**
 * Имитация обратного вызова: «внешняя система» сама идёт в наш API (ТЗ 3.5).
 *
 * Реплика настоящей работы CRM: она получает вебхук о брони и меняет её у нас
 * через `POST /api/hooks/inbound` с токеном доступа. Идемпотентность здесь
 * демонстрируется явно — повторный вызов с тем же `externalId` вернёт
 * `duplicate: true` и не тронет бронь второй раз.
 *
 * Запрос уходит по HTTP на этот же процесс (адрес — из `mockSystems.baseUrl`),
 * поэтому токен и заголовок `Authorization: Bearer …` проверяются по-настоящему.
 */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  const system = await db.collection('mockSystems').findOne({ businessId, kind: 'amocrm' })
  if (!system?.token) {
    fail('VALIDATION', { message: 'Имитация не настроена: запустите pnpm seed' })
  }

  const type = cleanText(params?.type, 60) || 'ping'
  const payload = params?.payload && typeof params.payload === 'object' ? { ...params.payload } : {}

  // Для событий по брони по умолчанию берём ближайшую будущую — так демо
  // работает без ручного копирования идентификаторов.
  if (type !== 'ping' && !payload.bookingId && !payload.externalId) {
    const booking = await db.collection('bookings')
      .find({ businessId, status: { $in: ['new', 'confirmed'] }, startsAt: { $gte: nowIso() } })
      .sort({ startsAt: 1 })
      .limit(1)
      .next()
    if (!booking) fail('VALIDATION', { message: 'Нет подходящей брони для события' })
    payload.bookingId = sid(booking._id)
  }

  const externalId = cleanText(params?.externalId, 140)
    || `amo-${type}-${Date.now().toString(36)}`

  const baseUrl = String(system.baseUrl || 'http://localhost:3021').replace(/\/+$/, '')
  const url = `${baseUrl}/api/hooks/inbound`
  const requestBody = JSON.stringify({ externalId, type, payload })

  let statusCode = 0
  let response: any = null
  let errorText = ''
  try {
    const responseRaw = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${system.token}`,
      },
      body: requestBody,
    })
    statusCode = responseRaw.status
    response = await responseRaw.json().catch(() => null)
  } catch (error: any) {
    errorText = String(error?.message || error)
  }

  return {
    ok: statusCode >= 200 && statusCode < 300,
    statusCode: statusCode || null,
    error: errorText || null,
    request: { url, type, externalId, payload },
    response,
  }
})
