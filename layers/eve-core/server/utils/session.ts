import type { Account } from '#eve-core/shared/types'
import type { H3Event } from 'h3'
import { randomBytes } from 'node:crypto'

/**
 * Server-side sessions for securityLevel 9.
 *
 * Sign-in writes a random token to the `sessions` collection and puts the same
 * token in an HTTP-only cookie. The cookie carries no account data, so a user
 * cannot promote themselves by editing it; every private request resolves the
 * account from the database.
 *
 * Level 1 keeps the old behaviour: the account is stored in the persisted
 * `*-user-store` cookie and `getSessionUser()` reads it.
 */
const SESSION_COLLECTION = 'sessions'
const SESSION_DAYS = 7
const SESSION_COOKIE_SUFFIX = '-session'

interface SessionRecord {
  token: string
  account_id: string
  created_at?: string
  expires_at: Date
}

function appId(): string {
  try {
    const runtimeConfig = useRuntimeConfig()
    const publicEnv = runtimeConfig.public?.env as { APP_ID?: string } | undefined
    if (publicEnv?.APP_ID) {
      return String(publicEnv.APP_ID)
    }
  } catch {
    // Fall back to the process environment for scripts.
  }
  return String(process.env.APP_ID || 'app')
}

export function sessionCookieName(): string {
  return `${appId()}${SESSION_COOKIE_SUFFIX}`
}

/**
 * Domain for the session cookie. Empty in a single-host deployment (the cookie
 * stays host-only). When the app serves tenant subdomains, set `BASE_DOMAIN`
 * (`ipanema.app`) so one sign-in is valid on the base domain and on every
 * `<slug>.<BASE_DOMAIN>` — otherwise a client who signs in on the main domain
 * would be logged out on their venue's subdomain.
 *
 * `localhost` (dev) and bare IPs are deliberately skipped: browsers treat them
 * specially and reject a `Domain=localhost` cookie on `example.localhost`, which
 * would break sign-in. Dev keeps a host-only cookie per subdomain.
 * `SESSION_COOKIE_DOMAIN` overrides both rules for unusual setups.
 */
export function sessionCookieDomain(): string | undefined {
  const explicit = String(process.env.SESSION_COOKIE_DOMAIN || '').trim()
  if (explicit) return explicit
  const base = String(process.env.BASE_DOMAIN || '').trim()
  if (!base || base === 'localhost' || /^\d{1,3}(\.\d{1,3}){3}$/.test(base)) return undefined
  return base
}

/** Drops password fields before an account leaves the server. */
export function stripAccountSecrets(account: Account): Account {
  const safe: Account = { ...account }
  delete safe.password
  delete safe.passwordHash
  return safe
}

export async function createSession(event: H3Event, accountId: string): Promise<string> {
  const token = randomBytes(32).toString('hex')
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000)

  await createOne(SESSION_COLLECTION, {
    token,
    account_id: String(accountId),
    expires_at: expiresAt,
  })

  const domain = sessionCookieDomain()
  setCookie(event, sessionCookieName(), token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: useSecurityLevel() >= 9 && String(useRuntimeConfig().public.env.MODE) === 'prod',
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60,
    ...(domain ? { domain } : {}),
  })

  return token
}

export async function getSessionAccount(event: H3Event): Promise<Account | undefined> {
  const token = getCookie(event, sessionCookieName())
  if (!token) {
    return undefined
  }

  const record = await findOne<SessionRecord>(SESSION_COLLECTION, { token })
  if (!record) {
    return undefined
  }

  const expiresAt = record.expires_at instanceof Date
    ? record.expires_at
    : new Date(String(record.expires_at))

  const expired = Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() <= Date.now()
  if (expired) {
    await db.collection(SESSION_COLLECTION).deleteOne({ token })
    return undefined
  }

  const account = await findOne<Account>('accounts', { _id: record.account_id })
  if (!account) {
    return undefined
  }

  return stripAccountSecrets(account)
}

export async function destroySession(event: H3Event): Promise<void> {
  const token = getCookie(event, sessionCookieName())
  if (token) {
    await db.collection(SESSION_COLLECTION).deleteOne({ token })
  }
  const domain = sessionCookieDomain()
  deleteCookie(event, sessionCookieName(), { path: '/', ...(domain ? { domain } : {}) })
}

/** Throws 401 when there is no valid session. */
export async function requireAccount(event: H3Event): Promise<Account> {
  const account = await getSessionAccount(event)
  if (!account) {
    Err('Not authorized', event, [], { statusCode: 401 })
  }
  return account as Account
}
