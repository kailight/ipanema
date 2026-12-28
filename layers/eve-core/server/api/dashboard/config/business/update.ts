import type {
  Config, H3Event
} from "#eve-core/shared/types";

export default defineEventHandler( async (H3Event:H3Event) => {
  const account = await requirePermission(H3Event, 'config', 'edit')
  const params = await useParams(H3Event) as any;

  console.info('dashboard/config/business/update', params);

  const business = params.business
  console.info('business', business)

  const _config:Config = session.config
  if (!_config) {
    Err('Config not found', H3Event)
  }
  _config.business = { ..._config.business, ...business }

  // The business name is the source's site title once a source exists, so a
  // name edit has to be written there; otherwise the merge masks it.
  const source = session.source
  if (source?.id && typeof business?.name === 'string') {
    const updatedSource = {
      ...source,
      site: { ...(source.site || {}), title: business.name },
    }
    await updateOne('sources', updatedSource)
    session.source = updatedSource
  }

  const config:Config = await updateOne<Config>('configs', _config )
  session.config = config

  await writeLog({
    account,
    entity: 'config',
    action: 'edit',
    data: { section: 'business' },
    pattern: 'updated the business config',
  })

  return {
    success: true,
    business: {
      ...(session.config.business || {}),
      ...(session.source?.site?.title ? { name: session.source.site.title } : {}),
    },
    source: session.source || null,
  }

})
