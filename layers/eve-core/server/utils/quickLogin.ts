import type { H3Event } from "h3";
import type { Account } from "#eve-core/shared/types";

export default async function quickLogin(userData:Account):Promise<Object|undefined> {
  console.info('quickLogin()', userData);

  console.info('userData.email',userData.email);

  if (!userData) {
    throw ('No user data')
  }
  if (!userData.email) {
    throw ('No email')
  }
  if (!userData.phone) {
    throw ('No phone')
  }

  const account = await findOne<Account>('accounts', { email: userData.email, phone: userData.phone } )

  return account
}