/**
 * Validation for the email fields in the dashboard/admin emailing settings.
 *
 * CC and BCC accept a short comma-separated list (comma or semicolon, as pasted
 * from mail clients). The limit keeps the config readable and stops a typo from
 * adding an accidental recipient to every booking email.
 */
export const MAX_EMAIL_ADDRESSES = 3

const EMAIL_PATTERN = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]{2,}$/

export interface EmailListCheck {
  emails: string[]
  invalid: string[]
  duplicate: boolean
  tooMany: boolean
  valid: boolean
}

/** Split a field value into trimmed addresses, keeping the original casing. */
export function splitEmailList(value: unknown): string[] {
  return String(value ?? '')
    .split(/[,;]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

export function isValidEmail(value: unknown): boolean {
  const email = String(value ?? '').trim()
  return EMAIL_PATTERN.test(email)
}

export function checkEmailList(
  value: unknown,
  max = MAX_EMAIL_ADDRESSES,
): EmailListCheck {
  const emails = splitEmailList(value)
  const invalid = emails.filter((email) => !isValidEmail(email))
  const seen = new Set<string>()
  let duplicate = false
  for (const email of emails) {
    const key = email.toLowerCase()
    if (seen.has(key)) duplicate = true
    seen.add(key)
  }

  return {
    emails,
    invalid,
    duplicate,
    tooMany: emails.length > max,
    valid: !invalid.length && emails.length <= max,
  }
}

/** Trim, de-duplicate (case-insensitively) and join with a comma. */
export function normalizeEmailList(value: unknown, max = MAX_EMAIL_ADDRESSES): string {
  const seen = new Set<string>()
  const emails: string[] = []
  for (const email of splitEmailList(value)) {
    const key = email.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    emails.push(email)
    if (emails.length === max) break
  }
  return emails.join(', ')
}
