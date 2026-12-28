import type { AppSource } from '#types'

/**
 * Резолвер контекста приложения для eve-core. Платформа Ipanema — один
 * `APP_ID = IPN`, поэтому из `sources` берётся запись развёртывания, а из
 * `configs` — платформенный конфиг. Бизнесы (тенанты) здесь не участвуют:
 * они резолвятся по поддомену в каждом запросе (см. `businessContext`).
 */
export default async function resolveIpanemaAppContext(appId: string) {
  const source = await findOne<AppSource>('sources', { id: appId })
  const businessId = source?.appId || appId
  const config = await findOne('configs', { Source: businessId })
  return { config, source }
}
