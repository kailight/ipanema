import type { ID } from './ID'
import type { AccountPermissions } from '../acl'

export default interface Account {
  _id         ?: ID
  firstName   ?: string
  lastName    ?: string
  avatarUrl   ?: string
  email       ?: string
  password    ?: string
  phone       ?: string
  gender      ?: string
  role        ?: string
  /** Per-account ARO/ACO overrides; win over the role grants. */
  permissions ?: AccountPermissions
  address     ?: string
  expanded    ?: boolean
  language    ?: string
  googleAuthorizationToken ?: string
}
