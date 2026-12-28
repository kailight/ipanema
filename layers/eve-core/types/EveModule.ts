import type { ID } from '../shared/types/ID'

export type EveModuleOptions = Record<string, any>

export default interface EveModule {
  _id?: ID
  id: string
  enabled: boolean
  installStatus: 'not-installed' | 'installed' | 'installed_pending' | 'failed'
  source?: string
  version?: string
  routes?: string[]
  dependsOn?: string[]
  installedAt?: string
  enabledAt?: string
  lastError?: string
  /** Options stored per app id, keyed by process.env.APP_ID. */
  appOptions?: Record<string, EveModuleOptions>
  /** Apps where the module stays active even when `enabled` is off. */
  requiredApps?: string[]
  /** Options resolved for the current app. Not persisted. */
  options?: EveModuleOptions
  /** The current app is in `requiredApps`. Not persisted. */
  required?: boolean
}
