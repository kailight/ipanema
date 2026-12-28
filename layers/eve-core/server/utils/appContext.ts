/**
 * Resolve a deployment id to the site/source record and the business config.
 *
 * eve-core stays domain-neutral: it knows `configs` and `APP_ID`. An app layer can
 * register a richer resolver (mapping a deployment id to its `sources` doc and
 * business config) without eve-core learning about that domain.
 */
export interface ResolvedAppContext {
  config: any | null
  source?: any | null
}

type AppContextResolver = (appId: string) => Promise<ResolvedAppContext | null>

let resolver: AppContextResolver | null = null

export function registerAppContextResolver(fn: AppContextResolver) {
  resolver = fn
}

export async function resolveAppContext(appId: string): Promise<ResolvedAppContext> {
  if (resolver) {
    const resolved = await resolver(appId)
    if (resolved) return resolved
  }

  const config = await findOne('configs', { Source: appId })
  return { config, source: null }
}
