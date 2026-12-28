/**
 * Приведение идентификаторов и телефонов к одному виду.
 *
 * Доменные документы (`halls`, `bookings`, `tariffs`, …) хранят ссылки на
 * `businesses` и другие сущности строками, а не ObjectId: коллекция `accounts`
 * остаётся единственной, где `_id` — ObjectId, и её идентификаторы тоже
 * сравниваются строками. Один тип ссылки на всю платформу убирает половину
 * ошибок «запрос вернул пусто».
 */

/** Строковый id из ObjectId, строки или уже разобранного значения. */
export function sid(value: any): string | null {
  if (value === undefined || value === null) return null
  if (typeof value === 'string') return value
  if (typeof value === 'object' && typeof value.toHexString === 'function') return value.toHexString()
  return String(value)
}

/** Строковый id или `null` для пустого значения. */
export function sidOrNull(value: any): string | null {
  const id = sid(value)
  return id && id.length ? id : null
}

export function nowIso(): string {
  return new Date().toISOString()
}

/** Список уникальных непустых строк из произвольного значения. */
export function stringList(value: any): string[] {
  const list = Array.isArray(value) ? value : value === undefined || value === null ? [] : [value]
  return [...new Set(list.map(item => String(item || '').trim()).filter(Boolean))]
}

/**
 * Телефон → `+7XXXXXXXXXX`. Для российских номеров `8XXXXXXXXXX` и десятизначных
 * номеров подставляется код страны; остальные сохраняются с `+`.
 */
export function normalizePhone(raw: any, countryCode = '7'): string {
  const source = String(raw || '').trim()
  if (!source) return ''
  const digits = source.replace(/\D/g, '')
  if (!digits) return ''

  if (digits.length === 11 && digits.startsWith('8')) return `+${countryCode}${digits.slice(1)}`
  if (digits.length === 10 && countryCode === '7') return `+7${digits}`
  if (source.startsWith('+')) return `+${digits}`
  if (digits.length > 11) return `+${digits}`
  return `+${countryCode}${digits}`
}

export function isValidPhone(phone: string): boolean {
  return /^\+\d{10,15}$/.test(String(phone || ''))
}

/** Нормализация ФИО/ника для хранения. */
export function cleanText(value: any, max = 200): string {
  return String(value ?? '').trim().slice(0, max)
}

/** Нормализация e-mail (или пустая строка). */
export function cleanEmail(value: any): string {
  const email = String(value ?? '').trim().toLowerCase()
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : ''
}
