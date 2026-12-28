/**
 * Access control model (ARO/ACO).
 *
 * A **role** (ARO) owns a list of grants: `{ entity, actions }`. An **account**
 * may carry per-account overrides with the same shape, which take priority over
 * the role. `*` is a wildcard for the entity and for the actions list, so a role
 * like `admin` can be expressed as one grant (`*` / `*`) plus a few denials.
 *
 * `developer` is not driven by data: the engine lets it do everything, so the
 * account holding it can never be locked out of the panel.
 */
import type { ID } from './types'

export interface AclGrant {
  entity: string
  actions: string[]
}

export interface AccountPermissions {
  allow?: AclGrant[]
  deny?: AclGrant[]
}

export interface RoleDoc {
  _id?: ID
  /** Role id, matching `Account.role` (`transport`, `manager`, ...). */
  id: string
  title?: string
  grants: AclGrant[]
  /** Explicit denials, applied after `grants`. */
  deny?: AclGrant[]
  created_at?: string
}

/** A flat, client-side permission list: `entity:action` strings. */
export type PermissionList = string[]

export interface LogEntry {
  _id?: ID
  entity: string
  action: string
  data?: Record<string, any>
  /** English template, e.g. `deleted order #{id}`. */
  pattern?: string
  /** `_id` of the account that performed (or attempted) the action. */
  Account?: ID
  /** True for a refused attempt. */
  denied?: boolean
  created_at?: string
}

/** True when one grant covers the requested entity/action pair. */
export const grantMatches = (grant: AclGrant, entity: string, action: string) => {
  if (!grant) return false
  const entityMatches = grant.entity === '*' || grant.entity === entity
  const actionMatches = Array.isArray(grant.actions)
    && (grant.actions.includes('*') || grant.actions.includes(action))
  return entityMatches && actionMatches
}

/** True when any grant in the list covers the requested pair. */
export const grantsMatch = (grants: AclGrant[] | undefined, entity: string, action: string) => {
  return !!grants?.some((grant) => grantMatches(grant, entity, action))
}

/** Fills `{key}` placeholders in a log pattern with values from `data`. */
export const renderPattern = (pattern: string, data: Record<string, any> = {}) => {
  return String(pattern || '').replace(/\{(\w+)\}/g, (match, key) => {
    const value = data?.[key]
    return value === undefined || value === null ? match : String(value)
  })
}
