import type { Account } from '#eve-core/shared/types'

/**
 * Returns the signed-in account for the current request.
 *
 * The server, not the browser, decides who is signed in. The client uses this
 * only to paint the right shell; every private endpoint checks again.
 */
export default defineEventHandler(async (event) => {
  let account: Account | undefined

  if (useStrictSecurity()) {
    account = await getSessionAccount(event)
  } else {
    account = await getSessionUser(event)
  }

  return { account: account ? stripAccountSecrets(account) : null }
})
