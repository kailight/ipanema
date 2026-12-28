import type { Account } from "#eve-core/shared/types";

/**
 * Self-service profile update.
 *
 * Only the signed-in account may be changed, and only its own profile fields.
 * Role, permissions and overrides are deliberately not writable here: those are
 * managed through `/api/admin/account/update`, which enforces the role
 * hierarchy. The endpoint used to accept any `_id` without a session, which let
 * a manager rewrite an admin/developer record (including its password).
 */
const PROFILE_FIELDS = ['firstName', 'lastName', 'email', 'phone', 'avatarUrl', 'gender'] as const

export default defineEventHandler(async (event) => {
  const session = await getSessionUser(event)
  if (!session?._id) {
    throw createError({ statusCode: 401, statusMessage: 'Not signed in' })
  }

  const params = await useParams(event)

  if (params?._id && String(params._id) !== String(session._id)) {
    throw createError({ statusCode: 403, statusMessage: 'Not authorized to update this account' })
  }

  const update: Record<string, any> = {}
  for (const field of PROFILE_FIELDS) {
    if (params?.[field] !== undefined) update[field] = params[field]
  }

  if (params?.password !== undefined) {
    if (!params.password) {
      throw createError({ statusCode: 400, statusMessage: 'You can not leave your password blank!' })
    }
    if (String(params.password).length < 6) {
      throw createError({ statusCode: 400, statusMessage: 'Password should be at least 6 characters long' })
    }
    update.password = params.password
  }

  if (update.email) {
    const email = String(update.email).trim().toLowerCase()
    const owner = await findOne<Account>('accounts', { email })
    if (owner && String(owner._id) !== String(session._id)) {
      throw createError({ statusCode: 400, statusMessage: 'An account with this email already exists' })
    }
    update.email = email
  }

  if (!Object.keys(update).length) {
    throw createError({ statusCode: 400, statusMessage: 'Nothing to update' })
  }

  const result = await updateOne<Account>('accounts', { ...update, _id: session._id })
  if (!result) {
    throw createError({ statusCode: 500, statusMessage: 'Could not update the account' })
  }

  const updated = await findOne<Account>('accounts', { _id: session._id })
  const account = { ...(updated || result) }
  delete (account as any).password

  return { account }
})
