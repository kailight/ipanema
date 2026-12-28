import { createError, getRouterParam, type H3Event } from 'h3'

export default defineEventHandler(async (event: H3Event) => {
  const account = await requirePermission(event as any, 'module', 'enable')

  const id = getRouterParam(event, 'id')
  const params = await useParams<{ enabled?: boolean, options?: Record<string, any> }>(event as any)
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Module id is missing' })

  const module = await getEveModule(id)
  if (!module) throw createError({ statusCode: 404, statusMessage: 'Module not found' })

  if (typeof params.enabled !== 'boolean') {
    throw createError({ statusCode: 400, statusMessage: 'enabled must be a boolean' })
  }
  if (params.options !== undefined && (typeof params.options !== 'object' || Array.isArray(params.options))) {
    throw createError({ statusCode: 400, statusMessage: 'options must be an object' })
  }
  if (params.enabled && module.installStatus !== 'installed') {
    throw createError({ statusCode: 409, statusMessage: 'Install the module before enabling it' })
  }

  const appId = getEveAppId()
  if (!params.enabled && isEveModuleRequired(module, appId)) {
    throw createError({ statusCode: 409, statusMessage: 'This module is required in this app' })
  }
  const appOptions = {
    ...(module.appOptions || {}),
    ...(params.options !== undefined ? { [appId]: params.options } : {}),
  }

  const updated = await upsertEveModule({
    ...module,
    enabled: params.enabled,
    enabledAt: params.enabled ? new Date().toISOString() : undefined,
    appOptions,
  })

  await writeLog({
    account,
    entity: 'module',
    action: 'enable',
    data: { id, enabled: params.enabled },
    pattern: `${params.enabled ? 'enabled' : 'disabled'} the {id} module`,
  })

  return { success: true, module: resolveEveModuleForApp(updated, appId) }
})
