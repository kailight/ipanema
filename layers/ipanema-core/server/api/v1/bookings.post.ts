import { requireApiBusiness } from '../../utils/apiTokens'
import { createBooking, findOrCreateClient, requireBusinessHall } from '../../utils/bookingService'
import { bookingDetails } from '../../utils/dto'
import { fail } from '../../utils/errors'
import { cleanText, isValidPhone, normalizePhone, sid } from '../../utils/ids'

/**
 * Создание брони через API (ТЗ 3.5).
 *
 * Обязателен `idempotencyKey`: внешняя система может повторить запрос при
 * таймауте, и повтор вернёт ту же бронь, а не создаст вторую. Ключ уникален в
 * рамках бизнеса (индекс `bookings { businessId, idempotencyKey }`), поэтому
 * одинаковые ключи разных арендаторов не мешают друг другу.
 */
export default defineIpnHandler(async (event) => {
  const { business } = await requireApiBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  const idempotencyKey = cleanText(params?.idempotencyKey, 100)
  if (!idempotencyKey) fail('VALIDATION', { field: 'idempotencyKey', message: 'Обязательное поле для API' })
  if (!params?.hallId || !params?.startsAt || !params?.endsAt) {
    fail('VALIDATION', { field: 'startsAt', message: 'Укажите зал и время' })
  }

  const hall = await requireBusinessHall(business, params.hallId)
  const phone = normalizePhone(params?.clientPhone)
  if (!isValidPhone(phone)) fail('VALIDATION', { field: 'clientPhone', message: 'Некорректный телефон' })

  const client = await findOrCreateClient({
    businessId,
    phone,
    name: cleanText(params?.clientName, 120),
  })

  const { booking, replay } = await createBooking({
    business,
    hall,
    startsAt: String(params.startsAt),
    endsAt: String(params.endsAt),
    source: 'api',
    clientId: sid(client._id),
    clientName: cleanText(params?.clientName, 120) || client.name,
    clientPhone: phone,
    comment: cleanText(params?.comment, 500),
    promoCode: cleanText(params?.promoCode, 40) || null,
    externalId: cleanText(params?.externalId, 120) || undefined,
    idempotencyKey,
  })

  return { booking: bookingDetails(booking, hall.name), replay }
})
