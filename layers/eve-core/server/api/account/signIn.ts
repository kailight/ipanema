import type { Account } from '#eve-core/shared/types'

/** Escapes user input before it becomes a regular expression. */
function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

async function findAccountByEmail(login: string): Promise<Account | undefined> {
  const exact = await findOne<Account>('accounts', { email: login })
  if (exact) {
    return exact
  }

  // People type their address in any case; account records are lower-case.
  return findOne<Account>('accounts', {
    email: { $regex: `^${escapeRegex(login)}$`, $options: 'i' },
  })
}

export default defineEventHandler(async (event) => {
  const params = await useParams(event)
  const login = String(params.login || '').trim()
  const password = String(params.password || '')

  if (!login || !password) {
    Err('No login or password', event, [], { statusCode: 400 })
  }

  const strict = useStrictSecurity()

  // Level 1 keeps the original plain-text comparison and returns the account
  // in the response; the client persists it as before.
  if (!strict) {
    const legacyAccount = await findOne<Account>('accounts', { password, email: login })
    if (!legacyAccount) {
      Err('Account not found', event, [], { statusCode: 401 })
    }
    return { account: stripAccountSecrets(legacyAccount as Account) }
  }

  const rateLimitKey = `signIn:${login.toLowerCase()}`
  if (!checkRateLimit(rateLimitKey, 10, 10 * 60 * 1000)) {
    Err('Too many attempts', event, [], { statusCode: 429 })
  }

  const account = await findAccountByEmail(login)
  if (!account) {
    // The same message for "no account" and "wrong password" avoids telling
    // an attacker which addresses exist.
    Err('Invalid email or password', event, [], { statusCode: 401 })
  }

  const record = account as Account

  if (isPasswordHash(record.passwordHash)) {
    if (!verifyPassword(password, record.passwordHash)) {
      Err('Invalid email or password', event, [], { statusCode: 401 })
    }
  } else if (record.password && record.password === password) {
    // First sign-in for an account seeded under level 1: replace the plain
    // text with a hash so it never travels or sits in Mongo again.
    const passwordHash = hashPassword(password)
    await db.collection('accounts').updateOne(
      { _id: record._id },
      { $set: { passwordHash }, $unset: { password: '' } },
    )
    record.passwordHash = passwordHash
    delete record.password
  } else {
    Err('Invalid email or password', event, [], { statusCode: 401 })
  }

  resetRateLimit(rateLimitKey)
  await createSession(event, String(record._id))

  return { account: stripAccountSecrets(record) }
})
