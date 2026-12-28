import type { Account } from "#eve-core/shared/types";

/**
 * Public registration.
 *
 * Registration always creates a `user` account. The request body used to be
 * written to the collection as-is, so a caller could send `role: 'developer'`
 * (or ACL overrides) and create a staff account.
 */
export default defineEventHandler(async (event) => {
  const params = await useParams(event)

  const email = String(params?.email || '').trim().toLowerCase()
  const password = String(params?.password || '')
  const firstName = String(params?.firstName || '').trim()
  const lastName = String(params?.lastName || '').trim()
  const phone = String(params?.phone || '').trim()

  if (!email) throw createError({ statusCode: 400, statusMessage: 'Please enter email address' })
  if (!password) throw createError({ statusCode: 400, statusMessage: 'Please enter password' })
  if (password.length < 6) throw createError({ statusCode: 400, statusMessage: 'Password should be at least 6 characters long' })
  if (!firstName) throw createError({ statusCode: 400, statusMessage: 'Please enter your first name' })

  const emailIsNonUnique = await findOne<Account>('accounts', { email })
  if (emailIsNonUnique) {
    throw createError({ statusCode: 400, statusMessage: 'An account with this email already exists' })
  }

  const account = await createOne<Account>('accounts', {
    email,
    password,
    firstName,
    lastName,
    phone,
    role: 'user',
  })

  const safeAccount = { ...account }
  delete (safeAccount as any).password

  return { account: safeAccount }
})
