/**
 * eve-core security levels.
 *
 * Level 1 — legacy. Passwords are compared as plain text and the signed-in
 *            account travels in a browser-writable cookie. Fine for a public
 *            marketing site, not acceptable for clinical data.
 *
 * Level 9 — strict. Passwords are scrypt hashes, sign-in creates a random
 *            server-side session, and the browser only holds an opaque
 *            HTTP-only session cookie. Server endpoints must call
 *            `requireAccount()` / `requireRole()` before touching private data.
 *
 * The level is set once in `nuxt.config.ts`:
 *
 *   securityLevel: 9
 *
 * and copied to `runtimeConfig.eve.securityLevel` by the securityLevel module.
 */
export const DEFAULT_SECURITY_LEVEL = 1
export const STRICT_SECURITY_LEVEL = 9

export function useSecurityLevel(): number {
  try {
    const runtimeConfig = useRuntimeConfig()
    const eve = runtimeConfig.eve as { securityLevel?: number } | undefined
    const level = Number(eve?.securityLevel)
    if (Number.isFinite(level) && level >= 1) {
      return level
    }
  } catch {
    // Scripts and tests call shared code outside a Nitro request.
  }

  return DEFAULT_SECURITY_LEVEL
}

export function useStrictSecurity(): boolean {
  return useSecurityLevel() >= STRICT_SECURITY_LEVEL
}
