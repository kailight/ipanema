import type { NitroApp } from "nitropack";
import { connect as connectToMongoDatabase } from "../utils/mongo/!connect";
import { resolveAppContext } from "../utils/appContext";
import { EVE_CORE_VERSION } from "../../shared/version";

/**
 * Generic Eve boot: connect to Mongo and load the deployment context for
 * APP_ID. `resolveAppContext` falls back to `configs`; an app layer may register
 * a resolver that also reads the deployment's `sources` record. The two documents
 * are kept separate in the session and merged only when they are read.
 *
 * Seeding is intentionally not done here. Each layer/app owns an install
 * script for the collections and documents it introduces.
 */
export default async (nitroApp: NitroApp) => {
  console.info(`eve-core v${EVE_CORE_VERSION} — security level ${useSecurityLevel()}`);

  const env = useEnv()
  const APP_ID = env.APP_ID

  await connectToMongoDatabase()

  const { config, source } = await resolveAppContext(APP_ID)

  if (!config) {
    console.error(
      `The site is not configured: no config for APP_ID = ${APP_ID}` +
      (source?.appId && source.appId !== APP_ID ? ` (source appId = ${source.appId})` : '') +
      `. Make sure the deployment has a source and its business config exists.`
    )
  }

  session.source = source || null
  session.config = config || {}
  session.APP_ID = APP_ID

  // Strict mode stores sessions in Mongo, so the lookup key must be unique and
  // expired rows should disappear on their own. Level 1 never writes here.
  if (useStrictSecurity()) {
    await db.collection('sessions').createIndex({ token: 1 }, { unique: true })
    await db.collection('sessions').createIndex({ expires_at: 1 }, { expireAfterSeconds: 0 })
  }
}
