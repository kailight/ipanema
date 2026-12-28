/**
 * Client-side view of the ARO/ACO rules.
 *
 * `permissions` is the flat `entity:action` list resolved by the server for the
 * signed-in account (role grants + future per-account overrides). Use `can()`
 * to hide controls; the server still enforces every endpoint.
 */
export default function usePermissions () {
  const { user, isDeveloper } = useUser()

  const permissions = computed<string[]>(() => user.value?.permissions || [])

  const can = (entity: string, action: string) => {
    if (isDeveloper.value) return true
    return permissions.value.includes(`${entity}:${action}`)
  }

  const canAny = (entity: string) => {
    if (isDeveloper.value) return true
    return permissions.value.some((permission:string) => permission.startsWith(`${entity}:`))
  }

  return { can, canAny, permissions }
}
