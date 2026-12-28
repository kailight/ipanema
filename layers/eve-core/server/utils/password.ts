import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

/**
 * Password hashing for securityLevel 9.
 *
 * Node's built-in scrypt is used instead of adding bcrypt/argon2, so strict
 * mode needs no extra native dependency. The stored value is self-describing:
 *
 *   scrypt$<salt hex>$<hash hex>
 *
 * `passwordHash` lives next to `password` on the account record. A legacy
 * plain-text account is upgraded on its first successful sign-in.
 */
const HASH_PREFIX = 'scrypt'
const SALT_BYTES = 16
const KEY_BYTES = 64

export function hashPassword(password: string): string {
  const salt = randomBytes(SALT_BYTES).toString('hex')
  const hash = scryptSync(password, salt, KEY_BYTES).toString('hex')
  return `${HASH_PREFIX}$${salt}$${hash}`
}

export function isPasswordHash(value?: string): boolean {
  return typeof value === 'string' && value.startsWith(`${HASH_PREFIX}$`)
}

export function verifyPassword(password: string, storedHash?: string): boolean {
  if (!password || !isPasswordHash(storedHash)) {
    return false
  }

  const parts = String(storedHash).split('$')
  if (parts.length !== 3) {
    return false
  }

  const salt = parts[1]
  const expected = Buffer.from(parts[2], 'hex')
  if (!salt || expected.length === 0) {
    return false
  }

  const actual = scryptSync(password, salt, expected.length)
  return timingSafeEqual(actual, expected)
}

/** Returns a human-readable problem, or null when the password is acceptable. */
export function passwordProblem(password: string): string | null {
  if (password.length < 10) {
    return 'Password must be at least 10 characters'
  }
  return null
}
