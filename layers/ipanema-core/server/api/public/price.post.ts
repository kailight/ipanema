import { requirePublicBusiness } from '../../utils/businessContext'
import { previewPrice } from '../../utils/availability'
import { findPromoCode, requireBusinessHall, tariffsForHall } from '../../utils/bookingService'
import { DomainError, fail } from '../../utils/errors'
import { cleanText, sid } from '../../utils/ids'

/**
 * Предпросмотр цены для формы брони: клиент видит итог с учётом промокода до
 * отправки. Ошибка промокода возвращается текстом, а не 422 — форма должна
 * показать её рядом с полем.
 */
export default defineIpnHandler(async (event) => {
  const business = await requirePublicBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  if (!params?.hallId || !params?.startsAt || !params?.endsAt) {
    fail('VALIDATION', { field: 'startsAt', message: 'Выберите зал и время' })
  }

  const hall = await requireBusinessHall(business, params.hallId)
  const tariffs = await tariffsForHall(businessId, sid(hall._id) as string)
  const code = cleanText(params?.promoCode, 40)

  const base = previewPrice({
    business, hall, tariffs,
    startsAt: String(params.startsAt),
    endsAt: String(params.endsAt),
  })

  if (!code) return { ...base, promoError: null }

  const promo = await findPromoCode(businessId, code)
  if (!promo) return { ...base, promoError: 'Промокод не найден' }

  try {
    const withPromo = previewPrice({
      business, hall, tariffs,
      startsAt: String(params.startsAt),
      endsAt: String(params.endsAt),
      promo,
    })
    return { ...withPromo, promoError: null }
  } catch (error) {
    if (error instanceof DomainError) return { ...base, promoError: error.message }
    throw error
  }
})
