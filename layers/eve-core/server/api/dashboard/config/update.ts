import type {
  Config, H3Event
} from "#eve-core/shared/types";

export default defineEventHandler( async (event:H3Event) => {
  const account = await requirePermission(event, 'config', 'edit')
  const params = await useParams(event) as any;

  console.info('dashboard/config/update()', params);

  const config = typeof params.config === 'string' ? JSON.parse(params.config) : params.config
  console.info('config', typeof config)

  // `site` and `googleAnalytics` belong to the deployment's source now, not to
  // the shared business config. Saving them here writes the source, so a local
  // or second domain keeps its own URL/analytics without duplicating payments,
  // services and email settings.
  const source = session.source
  if (source?.id && (config.site || config.googleAnalytics)) {
    const updatedSource = {
      ...source,
      ...(config.site ? { site: { ...(source.site || {}), ...config.site } } : {}),
      ...(config.googleAnalytics ? { googleAnalytics: config.googleAnalytics } : {}),
    }
    await updateOne('sources', updatedSource)
    session.source = updatedSource

    delete config.site
    delete config.googleAnalytics
  }

  const _config = await updateOne<Config>('configs', config )

  await writeLog({
    account,
    entity: 'config',
    action: 'edit',
    data: { Source: _config?.Source },
    pattern: 'updated the site settings',
  })

  return {
      config: _config
  }

})
