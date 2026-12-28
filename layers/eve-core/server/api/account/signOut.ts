/**
 * Clears the server-side session created by securityLevel 9.
 *
 * At level 1 there is nothing to clear here: the account lives in the
 * browser's persisted store and the client resets that itself.
 */
export default defineEventHandler(async (event) => {
  if (useStrictSecurity()) {
    await destroySession(event)
  }

  return { success: true }
})
