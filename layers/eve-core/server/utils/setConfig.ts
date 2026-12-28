import type {Config} from "#eve-core/shared/types";

const setConfig = async (config:Config) => {
  console.info('setConfig()', config)

  await updateOne<Config>('configs', config )
  session.config = config

}

export default setConfig