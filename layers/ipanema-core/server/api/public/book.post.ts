import { requirePublicBusiness } from '../../utils/businessContext'
import { createBooking, findOrCreateClient, requireBusinessHall } from '../../utils/bookingService'
import { bookingDetails } from '../../utils/dto'
import { fail } from '../../utils/errors'
import { cleanText, isValidPhone, normalizePhone, sid } from '../../utils/ids'

/**
 * Онлайн-бронь клиента (ТЗ 3.4).
 *
 * Источник — `client`, поэтому зал обязан быть открыт для онлайн-брони.
 * Аккаунт не обязателен: клиент идентифицируется телефоном, карточка заводится
 * автоматически. Если посетитель уже вошёл, бронь привязывается к аккаунту и
 * появится в кабинете.
 *
 * Занятость проверяет уникальный индекс слотов, а не предварительный запрос:
 * две одновременные попытки на одно время не создадут две брони — вторая
 * получит 409 с подсказкой ближайших свободных окон.
 */
export default defineIpnHandler(async (event) => {
  const business = await requirePublicBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  if (!params?.hallId) fail('VALIDATION', { field: 'hallId', message: 'Выберите зал' })
  if (!params?.startsAt || !params?.endsAt) fail('VALIDATION', { field: 'startsAt', message: 'Выберите время' })

  const name = cleanText(params?.clientName, 120)
  if (name.length < 2) fail('VALIDATION', { field: 'clientName', message: 'Укажите имя' })

  const phone = normalizePhone(params?.clientPhone)
  if (!isValidPhone(phone)) fail('VALIDATION', { field: 'clientPhone', message: 'Укажите телефон' })

  const hall = await requireBusinessHall(business, params.hallId)
  const account = await getSessionAccount(event)

  const client = await findOrCreateClient({
    businessId,
    phone,
    name,
    accountId: account ? sid(account._id) : null,
  })

  const { booking, replay } = await createBooking({
    business,
    hall,
    startsAt: String(params.startsAt),
    endsAt: String(params.endsAt),
    source: 'client',
    clientId: sid(client._id),
    clientName: name,
    clientPhone: phone,
    comment: cleanText(params?.comment, 500),
    promoCode: cleanText(params?.promoCode, 40) || null,
    idempotencyKey: cleanText(params?.idempotencyKey, 80) || undefined,
  })

  return {
    booking: bookingDetails(booking, hall.name),
    business: { slug: business.slug, name: business.name, currency: business.currency },
    replay,
  }
})
