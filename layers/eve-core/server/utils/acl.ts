import type { H3Event } from 'h3'
import type { Account } from '../../shared/types'
import type {
  AclGrant, LogEntry, PermissionList, RoleDoc
} from '../../shared/acl'
import { grantsMatch } from '../../shared/acl'

/**
 * Role grants are cached in-process for a few seconds. Role edits are rare and
 * a short TTL keeps permission changes live without a DB read per check.
 */
const ROLE_TTL = 15_000
const roleCache = new Map<string, { doc: RoleDoc | null, at: number }>()

export const clearRoleCache = () => roleCache.clear()

const getRoleDoc = async (role: string): Promise<RoleDoc | null> => {
  const cached = roleCache.get(role)
  if (cached && Date.now() - cached.at < ROLE_TTL) return cached.doc

  const doc = await findOne<RoleDoc>('roles', { id: role }) || null
  roleCache.set(role, { doc, at: Date.now() })
  return doc
}

/**
 * Permission resolution order:
 *
 * 1. no account -> deny;
 * 2. `developer` -> allow everything;
 * 3. per-account `deny` -> deny, then per-account `allow` -> allow (account
 *    overrides beat the role);
 * 4. role `deny` -> deny;
 * 5. role `grants` -> allow/deny by match;
 * 6. default deny.
 */
export const isAllowed = async (account: Account | undefined, entity: string, action: string) => {
  if (!account) return false
  if (account.role === 'developer') return true

  const own = account.permissions
  if (grantsMatch(own?.deny, entity, action)) return false
  if (grantsMatch(own?.allow, entity, action)) return true

  const role = account.role ? await getRoleDoc(account.role) : null
  if (!role) return false
  if (grantsMatch(role.deny, entity, action)) return false
  return grantsMatch(role.grants, entity, action)
}

type LogInput = {
  account?: Account | null
  entity: string
  action: string
  data?: Record<string, any>
  pattern?: string
  denied?: boolean
}

/** Writes one entry to the `logs` collection. Never throws into the request. */
export const writeLog = async ({ account, entity, action, data, pattern, denied }: LogInput) => {
  try {
    await createOne<LogEntry>('logs', {
      entity,
      action,
      data: data || {},
      pattern: pattern || `${action} ${entity}`,
      Account: account?._id,
      denied: !!denied,
      created_at: NOW('DR'),
    })
  } catch (error) {
    // Logging must never break the action it describes.
    console.error('writeLog failed', error)
  }
}

/**
 * Resolves the signed-in account and throws 401/403 when it may not perform
 * `action` on `entity`. A refused attempt is logged with `denied: true`.
 * Returns the account so the endpoint can reuse it for its mutation log.
 */
export const requirePermission = async (event: H3Event, entity: string, action: string) => {
  const account = await getSessionUser(event)

  if (!account) {
    throw createError({ statusCode: 401, statusMessage: 'Not signed in' })
  }

  if (await isAllowed(account, entity, action)) {
    return account
  }

  await writeLog({
    account,
    entity,
    action,
    denied: true,
    pattern: `was denied ${action} on ${entity}`,
    data: {
      path: getRequestURL(event).pathname,
      method: event.method,
    },
  })

  throw createError({ statusCode: 403, statusMessage: 'Not authorized' })
}

/**
 * Expands a role + overrides into a flat list of `entity:action` strings for
 * the client. The catalogue lives in the business layer, so the caller passes
 * it in; the engine stays domain-neutral.
 */
export const expandPermissions = async (
  account: Account | undefined,
  catalogue: Record<string, readonly string[]>
): Promise<PermissionList> => {
  if (!account) return []

  const permissions: PermissionList = []
  for (const [entity, actions] of Object.entries(catalogue)) {
    for (const action of actions) {
      if (await isAllowed(account, entity, action)) {
        permissions.push(`${entity}:${action}`)
      }
    }
  }
  return permissions
}

export type { AclGrant }
