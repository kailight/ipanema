// /layers/eve-core/nuxt.config.ts
import { createResolver, useNuxt } from '@nuxt/kit'
const { resolve } = createResolver(import.meta.url)

export default defineNuxtConfig({
  compatibilityDate: '2026-01-01',
  alias: {
    '#eve-core': resolve('.'),
    '#types': resolve('./shared/types'),
  },
  modules: [
    '@pinia/nuxt',
    'pinia-plugin-persistedstate/nuxt',
    // Copies the app's `securityLevel` option into the Nitro runtime config;
    // see server/utils/securityLevel.ts for what each level enables.
    resolve('./modules/securityLevel'),
  ],
  pinia: {
    storesDirs: [resolve('./app/stores')],
  },
  piniaPluginPersistedstate: {
    storage: 'cookies',
    cookieOptions: {
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
    },
  },
  hooks: {
    'modules:before'() {
      const nuxt = useNuxt()
      nuxt.options.piniaPluginPersistedstate = {
        ...nuxt.options.piniaPluginPersistedstate,
        key: `${process.env.APP_ID || 'app'}-%id`,
      }
    },
  },
  imports: {
    presets: [
      {
        from: resolve('./app/utils/store/factories'),
        imports: ['defineCollectionStore', 'defineEntityStore', 'useStoreRefs'],
      },
    ],
  },
})
