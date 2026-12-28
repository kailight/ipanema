import type {Config} from "#eve-core/shared/types";
import { resolveAppContext } from "./appContext";

const getConfig:()=>Promise<Config> = async ():Promise<Config> => {
  console.info('getConfig()')

  const APP_ID = session.APP_ID
  if (!APP_ID) {
    // Err('No APP_ID', H3Event)
    Err('No APP_ID', 'en')
  }

  // boot() already resolved the raw business config. Deployment-level overrides
  // (site, analytics) are merged on read by the app layer, not stored here.
  if (session.config?.Source) {
    return session.config as Config
  }

  const { config } = await resolveAppContext(APP_ID)
  if (!config) {
    // Err('Config not found', H3Event)
    Err('Config not found', 'en')
  }

  return config as Config

}

export default getConfig
