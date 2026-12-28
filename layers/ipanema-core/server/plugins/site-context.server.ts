import { registerAppContextResolver } from '../../../eve-core/server/utils/appContext'
import resolveIpanemaAppContext from '../utils/ipanemaAppContext'

// Регистрируется на импорте модуля, то есть раньше `boot.ts`, и подменяет
// стандартный резолвер eve-core: тот читает `configs` напрямую, наш — через
// запись развёртывания в `sources`.
registerAppContextResolver(resolveIpanemaAppContext)

export default defineNitroPlugin(() => {})
