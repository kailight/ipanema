/**
 * Type support for the `securityLevel` option in `nuxt.config.ts`.
 *
 * The runtime value is documented in `server/utils/securityLevel.ts`.
 * 1 = legacy, 9 = hashed passwords and server-side sessions.
 */
declare module 'nuxt/schema' {
  interface NuxtConfig {
    securityLevel?: number
  }
  interface NuxtOptions {
    securityLevel?: number
  }
  interface RuntimeConfig {
    eve?: {
      securityLevel?: number
      [key: string]: unknown
    }
  }
}

export {}
