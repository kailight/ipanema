/** Правила адреса бизнеса (поддомена). */

/** Служебные имена, которые нельзя занять бизнесу. */
export const RESERVED_SLUGS = [
  'www', 'api', 'admin', 'administrator', 'app', 'dashboard', 'auth', 'static', 'assets',
  'cdn', 'mail', 'smtp', 'b', 'me', 'docs', 'help', 'support', 'status', 'ipanema',
  'wildcard', 'localhost', 'test', 'demo',
]

export function normalizeSlug(input: string): string {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
}

export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9]([a-z0-9-]{0,38}[a-z0-9])?$/.test(slug)
}

/** Извлекает адрес бизнеса из хоста запроса (`slug.example.com` → `slug`). */
export function slugFromHost(host: string | undefined, baseDomain?: string): string | null {
  if (!host) return null
  const clean = String(host).split(':')[0].toLowerCase()
  const parts = clean.split('.')
  if (parts.length < 2) return null

  if (baseDomain) {
    const base = String(baseDomain).toLowerCase()
    if (clean === base || clean === `www.${base}`) return null
    if (clean.endsWith(`.${base}`)) {
      const prefix = clean.slice(0, clean.length - base.length - 1)
      return prefix || null
    }
  }

  // Разработка: `slug.localhost`, `slug.ipanema.local`. Голый `localhost` и
  // `127.0.0.1` тенантом не считаются.
  if (parts.length === 2 && parts[1] === 'localhost') return parts[0]
  if (parts.length >= 3) return parts[0]
  return null
}
