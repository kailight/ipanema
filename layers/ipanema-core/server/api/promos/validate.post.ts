import { requireAccountBusiness } from '../../utils/businessContext'
import { requireBusinessHall, tariffsForHall, findPromoCode } from '../../utils/bookingService'
import { previewPrice } from '../../utils/availability'
import { DomainError } from '../../utils/errors'
import { fail } from '../../utils/errors'
import { cleanText, sid } from '../../utils/ids'

/**
 * Проверка промокода к конкретной брони (ТЗ 3.6.1). Ошибка домена не летит
 * наружу: клиенту нужно объяснение, а не 422, поэтому причина возвращается
 * текстом, а `valid: false`.
 */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  const code = cleanText(params?.code, 40)
  if (!code) fail('VALIDATION', { field: 'code', message: 'Введите промокод' })
  if (!params?.hallId || !params?.startsAt || !params?.endsAt) {
    fail('VALIDATION', { field: 'startsAt', message: 'Укажите зал и время' })
  }

  const hall = await requireBusinessHall(business, params.hallId)
  const tariffs = await tariffsForHall(businessId, sid(hall._id) as string)

  const base = previewPrice({
    business, hall, tariffs,
    startsAt: String(params.startsAt),
    endsAt: String(params.endsAt),
  })

  const promo = await findPromoCode(businessId, code)
  if (!promo) return { valid: false, reason: 'Промокод не найден', code }

  try {
    const withPromo = previewPrice({
      business, hall, tariffs,
      startsAt: String(params.startsAt),
      endsAt: String(params.endsAt),
      promo,
    })
    return {
      valid: true,
      code,
      base: base.total,
      discount: withPromo.discount,
      total: withPromo.total,
    }
  } catch (error) {
    if (error instanceof DomainError) return { valid: false, reason: error.message, code }
    throw error
  }
})
