import { FIXED_OTP_CODE, issueOtpCode } from '../../utils/otp'
import { fail } from '../../utils/errors'
import { isValidPhone, normalizePhone } from '../../utils/ids'

/**
 * Запрос кода входа по телефону (ТЗ 3.1).
 *
 * Паролей в системе нет: вход — телефон + одноразовый код. Ответ не различает
 * «номер есть» и «номера нет» — аккаунт создаётся при первом успешном вводе
 * кода, поэтому enumeration не работает.
 */
export default defineIpnHandler(async (event) => {
  const params = await useParams(event)
  const phone = normalizePhone(params?.phone)
  const purpose = params?.purpose === 'staff' ? 'staff' : 'client'

  if (!isValidPhone(phone)) {
    fail('VALIDATION', { field: 'phone', message: 'Введите телефон в формате +7XXXXXXXXXX' })
  }
  if (!checkRateLimit(`otp-request:${phone}`, 5, 15 * 60 * 1000)) {
    fail('RATE_LIMITED')
  }

  await issueOtpCode(phone, purpose)

  // Демо-код показываем в ответе только вне прода: в боевом развёртывании это
  // подсказывало бы код входа (см. `OTP_FIXED_CODE` в docs/deployment.md).
  const isProd = String(useRuntimeConfig().public.env.MODE) === 'prod'
  const devCode = FIXED_OTP_CODE && !isProd ? FIXED_OTP_CODE : null

  return { ok: true, phone, purpose, devCode }
})
