import { createHash, randomInt } from 'node:crypto'
import { db } from '../../../eve-core/server/utils/mongo/!connect'
import { fail } from './errors'
import { nowIso } from './ids'

/**
 * Одноразовые коды входа по телефону.
 *
 * Код живёт в `otpCodes` до `expiresAt` (TTL-индекс удаляет строку сам). В базе
 * лежит только хеш: даже с доступом на чтение коллекции код не восстановить.
 *
 * Внешнего SMS-провайдера нет, поэтому сервер печатает код в лог. Демо-режим
 * включается переменной `OTP_FIXED_CODE` (в `.env`/`.env.dev` это `0000`): тогда
 * фиксированный код принимается всегда, а запрос кода отдаёт его в ответе для
 * подсказки в интерфейсе. Без переменной (боевое развёртывание) код случайный и
 * наружу не отдаётся.
 */

export type OtpPurpose = 'client' | 'staff'

const COLLECTION = 'otpCodes'
const CODE_TTL_MINUTES = 10
const MAX_REQUESTS_PER_WINDOW = 5
const REQUEST_WINDOW_MINUTES = 15
const MAX_VERIFY_ATTEMPTS = 5

/** Демо-код входа. Пусто — режим выключен и используются случайные коды. */
export const FIXED_OTP_CODE = String(process.env.OTP_FIXED_CODE ?? '')

function hashCode(phone: string, purpose: string, code: string): string {
  return createHash('sha256').update(`${phone}:${purpose}:${code}:ipanema`).digest('hex')
}

function randomCode(): string {
  return String(randomInt(0, 10000)).padStart(4, '0')
}

/** Выдаёт код и записывает его хеш. Возвращает сам код для демо-режима. */
export async function issueOtpCode(phone: string, purpose: OtpPurpose = 'client'): Promise<string> {
  const since = new Date(Date.now() - REQUEST_WINDOW_MINUTES * 60000).toISOString()
  const recent = await db.collection(COLLECTION).countDocuments({ phone, purpose, createdAt: { $gte: since } })
  if (recent >= MAX_REQUESTS_PER_WINDOW) fail('RATE_LIMITED')

  const code = FIXED_OTP_CODE || randomCode()
  const expiresAt = new Date(Date.now() + CODE_TTL_MINUTES * 60000)

  await db.collection(COLLECTION).deleteMany({ phone, purpose })
  await db.collection(COLLECTION).insertOne({
    phone,
    purpose,
    codeHash: hashCode(phone, purpose, code),
    attempts: 0,
    createdAt: nowIso(),
    expiresAt,
  })

  if (!FIXED_OTP_CODE) {
    // Провайдера SMS нет: код уходит в лог, его читает оператор/тест.
    console.info(`ipanema-core: код входа для ${phone} — ${code}`)
  }

  return code
}

/** Проверяет код. Бросает `VALIDATION`/`RATE_LIMITED` при неверном/просроченном. */
export async function consumeOtpCode(phone: string, purpose: OtpPurpose, code: string): Promise<void> {
  const entry = await db.collection(COLLECTION).findOne({ phone, purpose })
  if (!entry) fail('VALIDATION', { field: 'code', message: 'Код не запрошен или уже использован' })

  const expiresAt = entry.expiresAt instanceof Date ? entry.expiresAt : new Date(String(entry.expiresAt))
  if (Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() <= Date.now()) {
    await db.collection(COLLECTION).deleteOne({ _id: entry._id })
    fail('VALIDATION', { field: 'code', message: 'Код истёк, запросите новый' })
  }

  if (Number(entry.attempts || 0) >= MAX_VERIFY_ATTEMPTS) {
    await db.collection(COLLECTION).deleteOne({ _id: entry._id })
    fail('RATE_LIMITED')
  }

  // Фиксированный демо-код принимается всегда, даже если запись уже израсходована.
  const valid = (FIXED_OTP_CODE && code === FIXED_OTP_CODE) || hashCode(phone, purpose, code) === entry.codeHash
  if (!valid) {
    await db.collection(COLLECTION).updateOne({ _id: entry._id }, { $inc: { attempts: 1 } })
    fail('VALIDATION', { field: 'code', message: 'Неверный код' })
  }

  // Код одноразовый: после успеха строку убираем.
  await db.collection(COLLECTION).deleteOne({ _id: entry._id })
}
