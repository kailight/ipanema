import { createResolver, useNuxt } from '@nuxt/kit'
const { resolve } = createResolver(import.meta.url)

/**
 * Доменный слой Ipanema: бизнесы (тенанты), залы, тарифы, брони и интеграции.
 * Расширяет доменно-нейтральные слои `eve-ui` (дизайн-система) и `eve-core`
 * (аккаунты, сессии, конфиг, страницы, реестр модулей). Приложение расширяет
 * только этот слой и не перечисляет `eve-*` напрямую.
 */
export default defineNuxtConfig({
  extends: ['../eve-ui', '../eve-core'],
  compatibilityDate: '2026-01-01',
  devtools: { enabled: false },

  alias: {
    '#types': resolve('./shared/types'),
    '#this': resolve('.'),
    '#ipanema-core': resolve('.'),
  },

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
        from: resolve('../eve-core/app/utils/store/factories'),
        imports: ['defineCollectionStore', 'defineEntityStore', 'useStoreRefs'],
      },
    ],
  },

  // `unhead` инлайнится на сервере: иначе Nitro выносит его в externals и он
  // не попадает в собранный образ.
  nitro: {
    externals: {
      inline: ['unhead'],
    },
  },

  css: [
    'quill/dist/quill.snow.css',
  ],

  ssr: true,
})
