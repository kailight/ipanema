import type { Account } from "#eve-core/shared/types";

/**
 * Creates the account that backs a public order.
 *
 * The caller passes the visitor's profile, not a staff role: force `user` and
 * copy only profile fields so a crafted order payload cannot register an
 * admin/developer account (or ACL overrides).
 */
export default async function quickRegister(userData: Partial<Account>): Promise<Account | undefined> {

  if (!userData) {
    throw ('No user data')
  }

  const account = await createOne<Account>('accounts', {
    firstName: String(userData.firstName || '').trim(),
    lastName: String(userData.lastName || '').trim(),
    email: String(userData.email || '').trim().toLowerCase(),
    phone: String(userData.phone || '').trim(),
    password: generatePassword(),
    role: 'user',
  })

  return account
}
