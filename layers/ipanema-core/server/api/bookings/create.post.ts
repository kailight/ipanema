import { requireAccountBusiness } from '../../utils/businessContext'
import { requireBusinessHall, createBooking, findOrCreateClient } from '../../utils/bookingService'
import { bookingDetails } from '../../utils/dto'
import { fail } from '../../utils/errors'
import { cleanText, isValidPhone, normalizePhone, sid } from '../../utils/ids'

/**
 * Бронь сотрудником (ТЗ 3.4). Зал берётся только из своего бизнеса, окно
 * проверяется доменными правилами, а клиент получает карточку в базе бизнеса.
 */
export default defineIpnHandler(async (event) => {
  const { business, account } = await requireAccountBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  if (!params?.hallId) fail('VALIDATION', { field: 'hallId', message: 'Выберите зал' })
  if (!params?.startsAt || !params?.endsAt) fail('VALIDATION', { field: 'startsAt', message: 'Укажите время' })

  const hall = await requireBusinessHall(business, params.hallId)

  const phone = normalizePhone(params?.clientPhone)
  if (params?.clientPhone && !isValidPhone(phone)) {
    fail('VALIDATION', { field: 'clientPhone', message: 'Некорректный телефон' })
  }

  const client = phone
    ? await findOrCreateClient({
      businessId,
      phone,
      name: cleanText(params.clientName, 120),
      createdBy: sid(account._id),
    })
    : null

  const { booking, replay } = await createBooking({
    business,
    hall,
    startsAt: String(params.startsAt),
    endsAt: String(params.endsAt),
    source: 'admin',
    clientId: client ? sid(client._id) : null,
    clientName: cleanText(params?.clientName, 120) || client?.name,
    clientPhone: phone,
    comment: cleanText(params?.comment, 500),
    promoCode: cleanText(params?.promoCode, 40) || null,
    createdBy: sid(account._id),
    status: params?.status === 'new' ? 'new' : 'confirmed',
    paymentStatus: ['unpaid', 'partial', 'paid', 'refunded'].includes(params?.paymentStatus) ? params.paymentStatus : 'unpaid',
    paidAmount: Number(params?.paidAmount) || 0,
  })

  return { booking: bookingDetails(booking, hall.name), replay }
})
