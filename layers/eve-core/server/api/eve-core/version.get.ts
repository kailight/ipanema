import { EVE_CORE_VERSION } from '#eve-core/shared/version'

/**
 * Reports which eve-core copy this deployment runs.
 *
 * Copies of the layer are not published, so the version in the response is the
 * only quick way to check a live box: `curl https://host/api/eve-core/version`.
 */
export default defineEventHandler(() => {
  return {
    version: EVE_CORE_VERSION,
    securityLevel: useSecurityLevel(),
    strict: useStrictSecurity(),
  }
})
