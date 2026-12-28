import type { Account } from '#eve-core/shared/types'
import type { Business } from '#types'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { consumeOtpCode } from '../../utils/otp'
import { fail } from '../../utils/errors'
import { cleanText, isValidPhone, normalizePhone, sid } from '../../utils/ids'

/**
 * Проверка кода и вход (ТЗ 3.1).
 *
 * Первый успешный вход создаёт аккаунт eve-core; далее серверная сессия
 * (securityLevel 9) кладёт в cookie только случайный токен. Ответ содержит
 * аккаунт и бизнес пользователя, чтобы клиент сразу решил, куда вести: в
 * онбординг или в кабинет бизнеса.
 */
export default defineIpnHandler(async (event) => {
  const params = await useParams(event)
  const phone = normalizePhone(params?.phone)
  const code = cleanText(params?.code, 8)
  const purpose = params?.purpose === 'staff' ? 'staff' : 'client'
  const name = cleanText(params?.name, 120)

  if (!isValidPhone(phone)) fail('VALIDATION', { field: 'phone', message: 'Введите корректный телефон' })
  if (!/^\d{4,8}$/.test(code)) fail('VALIDATION', { field: 'code', message: 'Введите код из сообщения' })

  if (!checkRateLimit(`otp-verify:${phone}`, 20, 15 * 60 * 1000)) fail('RATE_LIMITED')
  await consumeOtpCode(phone, purpose, code)
  resetRateLimit(`otp-verify:${phone}`)

  let account = await db.collection('accounts').findOne({ phone }) as unknown as Account | null
  if (!account) {
    const doc: Account = {
      phone,
      role: purpose === 'staff' ? 'manager' : 'user',
      language: 'ru',
      ...(name ? { firstName: name } : {}),
    }
    const inserted = await db.collection('accounts').insertOne(doc as any)
    account = { ...doc, _id: sid(inserted.insertedId) as string }
  }

  const accountId = sid(account._id) as string
  await createSession(event, accountId)

  const business = await db.collection('businesses').findOne({
    $or: [{ ownerAccountId: accountId }, { staffAccountIds: accountId }],
  }) as unknown as Business | null

  return {
    account: stripAccountSecrets(account),
    business: business
      ? { id: sid(business._id), slug: business.slug, name: business.name, status: business.status }
      : null,
  }
})
