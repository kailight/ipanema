import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { createError } from 'h3'
import type EveModule from '../../types/EveModule'

const COLLECTION = 'eveModules'

export function getEveRepoRoot(): string {
  const current = process.cwd()
  if (existsSync(resolve(current, 'nuxt.config.ts'))) return current
  if (existsSync(resolve(current, '..', 'nuxt.config.ts'))) return resolve(current, '..')
  return current
}

export function getEveAppId(): string {
  // Content scope, not the deployment id: every deployment (including a backup
  // or preview app) reads the same pages, sections, FAQ and module options.
  return session.source?.appId || session.APP_ID || process.env.APP_ID || 'app'
}

export async function getEveModule(id: string): Promise<EveModule | undefined> {
  return await findOne<EveModule>(COLLECTION, { id })
}

export async function listEveModules(): Promise<EveModule[]> {
  return await findMany<EveModule>(COLLECTION, {}, 1000, { id: 1 })
}

export function isEveModuleRequired(module: EveModule | undefined | null, appId = getEveAppId()): boolean {
  return !!module && (module.requiredApps || []).includes(appId)
}

export function isEveModuleActive(module: EveModule | undefined | null, appId = getEveAppId()): boolean {
  if (!module || module.installStatus !== 'installed') return false
  return module.enabled === true || isEveModuleRequired(module, appId)
}

export async function isEveModuleEnabled(id: string, appId = getEveAppId()): Promise<boolean> {
  return isEveModuleActive(await getEveModule(id), appId)
}

export function resolveEveModuleForApp<T extends EveModule>(module: T | undefined | null, appId = getEveAppId()): T | null {
  if (!module) return null
  const { options: _resolved, required: _required, ...stored } = module as EveModule
  return {
    ...stored,
    enabled: isEveModuleActive(module, appId),
    required: isEveModuleRequired(module, appId),
    options: stored.appOptions?.[appId] || {},
  } as T
}

export async function getEveModuleForApp(id: string, appId = getEveAppId()): Promise<EveModule | null> {
  return resolveEveModuleForApp(await getEveModule(id), appId)
}

export async function listEveModulesForApp(appId = getEveAppId()): Promise<EveModule[]> {
  const modules = await listEveModules()
  return modules.map(module => resolveEveModuleForApp(module, appId) as EveModule)
}

export async function setEveModuleAppOptions(
  id: string,
  options: Record<string, any>,
  appId = getEveAppId(),
): Promise<EveModule | undefined> {
  const module = await getEveModule(id)
  if (!module) return undefined
  const { options: _resolved, required: _required, ...stored } = module
  const updated = await upsertEveModule({
    ...stored,
    appOptions: {
      ...(stored.appOptions || {}),
      [appId]: options,
    },
  })
  return resolveEveModuleForApp(updated, appId) as EveModule
}

export async function requireEveModule(id: string): Promise<void> {
  if (!(await isEveModuleEnabled(id))) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
}

export async function upsertEveModule(module: EveModule): Promise<EveModule> {
  const { options: _resolved, required: _required, ...stored } = module
  const existing = await getEveModule(stored.id)
  if (existing?._id) {
    const next = { ...existing, ...stored, _id: existing._id }
    await updateOne<EveModule>(COLLECTION, next as any)
    return next
  }
  const created = await createOne<EveModule>(COLLECTION, stored as any)
  return (created || stored) as EveModule
}

export function getAllowedEveModuleSource(id: string): string | undefined {
  const sources: Record<string, string> = {
    'eve-blog': 'local:layers/eve-blog',
    'eve-faq': 'local:layers/eve-faq',
    'eve-gallery': 'local:layers/eve-gallery',
  }
  return sources[id]
}
