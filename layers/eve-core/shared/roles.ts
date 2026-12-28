/**
 * Account role hierarchy. A higher rank can manage every role below it:
 * a manager may create transport and user accounts, an admin may also create
 * managers, and a developer may create any role (including another developer).
 */
export const ROLES = ['user', 'transport', 'manager', 'admin', 'developer'] as const

export type Role = typeof ROLES[number]

export const roleRank = (role?: string) => {
  return ROLES.indexOf(role as Role)
}

export const canAssignRole = (actorRole?: string, targetRole?: string) => {
  if (!actorRole || !targetRole) return false
  if (ROLES.indexOf(targetRole as Role) === -1) return false
  if (actorRole === 'developer') return true

  const actorRank = roleRank(actorRole)
  const targetRank = roleRank(targetRole)
  return actorRank > 0 && targetRank >= 0 && targetRank < actorRank
}
