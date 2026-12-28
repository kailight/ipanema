import { defineNuxtModule } from '@nuxt/kit'

/**
 * Maps the `securityLevel` Nuxt option to the Nitro runtime config.
 *
 * Nuxt does not pass unknown top-level options to the server runtime, and the
 * server cannot import `nuxt.config.ts`. A module runs in both places, so it
 * copies the number across once at build time. The server then reads
 * `useRuntimeConfig().eve.securityLevel` at request time.
 */
export default defineNuxtModule({
  meta: {
    name: 'eve-security-level',
    configKey: 'securityLevel',
  },
  setup(_options, nuxt) {
    const configured = Number((nuxt.options as { securityLevel?: number }).securityLevel)
    const securityLevel = Number.isFinite(configured) && configured >= 1 ? configured : 1

    const runtimeConfig = nuxt.options.runtimeConfig as {
      eve?: Record<string, unknown>
    }

    runtimeConfig.eve = {
      ...(runtimeConfig.eve || {}),
      securityLevel,
    }
  },
})
