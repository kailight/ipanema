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

  setCookie(event, sessionCookieName(), token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: useSecurityLevel() >= 9 && String(useRuntimeConfig().public.env.MODE) === 'prod',
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60,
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
  deleteCookie(event, sessionCookieName(), { path: '/' })
}

/** Throws 401 when there is no valid session. */
export async function requireAccount(event: H3Event): Promise<Account> {
  const account = await getSessionAccount(event)
  if (!account) {
    Err('Not authorized', event, [], { statusCode: 401 })
  }
  return account as Account
}
