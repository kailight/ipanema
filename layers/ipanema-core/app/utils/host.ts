/**
 * Разбор адреса бизнеса из Host.
 *
 * Один и тот же парсер нужен и сторожу маршрутов, и странице брони, поэтому он
 * живёт в общих утилитах приложения. Сервер дополнительно знает про
 * `BASE_DOMAIN`; на клиенте доступен только текущий Host браузера, которого для
 * поддомена `<slug>.localhost` достаточно.
 */
export const RESERVED_HOSTS = ['localhost', '127.0.0.1', '0.0.0.0', '::1']

export function slugFromHostname(host: string | undefined | null): string | null {
  const clean = String(host || '').split(':')[0].toLowerCase()
  if (!clean) return null
  if (RESERVED_HOSTS.includes(clean)) return null

  const parts = clean.split('.')
  // `slug.localhost` в разработке.
  if (parts.length === 2 && parts[1] === 'localhost') return parts[0] || null
  // `slug.example.com` и прочие поддомены.
  if (parts.length >= 3) return parts[0] || null
  return null
}
