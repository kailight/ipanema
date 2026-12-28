import type { ID } from './ID'

export interface AppSourceSite {
  title?: string
  description?: string
  url?: string
  devPort?: number
  baseUrl?: string
}

/** Запись развёртывания платформы (`sources`): тот же контракт, что в других
 * проектах компании, но без чужих полей. Здесь `id === appId === 'IPN'`. */
export default interface AppSource {
  _id?: ID
  id: string
  appId: string
  title?: string
  color?: string
  site?: AppSourceSite
  config?: Record<string, { baseUrl?: string }>
  modules?: Record<string, boolean>
  created_at?: string
  updated_at?: string
}
