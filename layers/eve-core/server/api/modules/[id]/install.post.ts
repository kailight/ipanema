import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { createError, getRouterParam, type H3Event } from 'h3'

export default defineEventHandler(async (event: H3Event) => {
  const account = await requirePermission(event as any, 'module', 'install')
  const id = getRouterParam(event, 'id')
  if (!id || !/^[a-z0-9-]+$/.test(id)) throw createError({ statusCode: 400, statusMessage: 'Invalid module id' })
  const module = await getEveModule(id)
  if (!module) throw createError({ statusCode: 404, statusMessage: 'Module not found' })
  if (module.installStatus === 'installed' || module.installStatus === 'installed_pending') {
    return { success: true, module, rebuildRequested: false }
  }
  const allowedSource = getAllowedEveModuleSource(id)
  if (!allowedSource || module.source !== allowedSource) throw createError({ statusCode: 403, statusMessage: 'Module source is not allowed' })
  const repoRoot = getEveRepoRoot()
  const now = new Date().toISOString()
  if (allowedSource.startsWith('local:')) {
    const localPath = resolve(repoRoot, allowedSource.slice('local:'.length))
    if (!existsSync(localPath)) throw createError({ statusCode: 500, statusMessage: 'Local module directory not found' })
  } else {
    throw createError({ statusCode: 400, statusMessage: 'Unsupported module source' })
  }
  const updated = await upsertEveModule({ ...module, installStatus: 'installed', installedAt: now, lastError: undefined })

  await writeLog({
    account,
    entity: 'module',
    action: 'install',
    data: { id },
    pattern: 'installed the {id} module',
  })

  return { success: true, module: updated, rebuildRequested: false }
})
