import type {
  Config, H3Event
} from "#eve-core/shared/types";

/**
 * Save the site settings on the deployment's `sources` record.
 *
 * The session keeps the business config and the source as separate raw
 * documents; reads merge them (site/analytics from the source). Writing these
 * fields to `configs` would therefore be silently masked on the next load.
 * When no source exists (generic installs) the business config is the fallback.
 */
export default defineEventHandler( async (event:H3Event) => {
  const account = await requirePermission(event, 'config', 'edit')
  const params = await useParams(event) as any;

  console.info('dashboard/config/site/update', params);

  const site = params.site && typeof params.site === 'object' ? params.site : null
  const googleAnalytics = params.googleAnalytics && typeof params.googleAnalytics === 'object'
    ? params.googleAnalytics
    : null

  if (!site && !googleAnalytics) {
    throw createError({ statusCode: 400, statusMessage: 'No site settings to update' })
  }

  const _config:Config = session.config
  if (!_config) {
    Err('Config not found', event)
  }

  const source = session.source
  let effectiveSite
  let effectiveAnalytics
  let effectiveBusiness = _config.business

  if (source?.id) {
    const updatedSource = {
      ...source,
      ...(site ? { site: { ...(source.site || {}), ...site } } : {}),
      ...(googleAnalytics
        ? { googleAnalytics: { ...(source.googleAnalytics || {}), ...googleAnalytics } }
        : {}),
    }
    await updateOne('sources', updatedSource)
    session.source = updatedSource

    effectiveSite = updatedSource.site
    effectiveAnalytics = updatedSource.googleAnalytics
    // `[business_name]` in the email templates follows the site title.
    effectiveBusiness = updatedSource.site?.title
      ? { ...(_config.business || {}), name: updatedSource.site.title }
      : _config.business
  } else {
    const updated = await updateOne<Config>('configs', {
      ..._config,
      ...(site ? { site: { ...(_config.site || {}), ...site } } : {}),
      ...(googleAnalytics
        ? { googleAnalytics: { ...(_config.googleAnalytics || {}), ...googleAnalytics } }
        : {}),
    })
    session.config = updated
    effectiveSite = updated.site
    effectiveAnalytics = updated.googleAnalytics
    effectiveBusiness = updated.business
  }

  await writeLog({
    account,
    entity: 'config',
    action: 'edit',
    data: { section: 'site' },
    pattern: 'updated the site config',
  })

  return {
    success: true,
    site: effectiveSite,
    googleAnalytics: effectiveAnalytics,
    business: effectiveBusiness,
    source: session.source || null,
  }

})
