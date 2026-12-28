// https://nuxt.com/docs/api/configuration/nuxt-config

import { createResolver } from '@nuxt/kit'

const env = process.env
const { resolve } = createResolver(import.meta.url)

export default defineNuxtConfig({
  compatibilityDate: '2026-01-01',

  // Уровень безопасности eve-core. 9 — scrypt-хеши, серверные сессии в коллекции
  // `sessions` и HTTP-only cookie. Контракт уровней — в
  // layers/eve-core/server/utils/securityLevel.ts. Понижать запрещено.
  securityLevel: 9,

  // Приложение расширяет только доменный слой; сам слой расширяет eve-ui/eve-core.
  extends: [
    './layers/ipanema-core',
  ],

  devtools: {
    enabled: false
  },

  modules: [
    '@pinia/nuxt',
    'pinia-plugin-persistedstate/nuxt',
    '@vueuse/nuxt',
    '@nuxt/icon',
    'nuxt-viewport',
  ],

  // nuxt-viewport: `useBreakpoint()` из eve-ui читает эти имена.
  viewport: {
    breakpoints: {
      smobile: 375,
      mobile: 640,
      tablet: 768,
      desktopSmall: 1024,
      desktopMedium: 1280,
      desktop: 1536,
    },
  },

  css: [
    resolve('./app/assets/css/site.styl'),
  ],

  runtimeConfig: {
    env: {
      APP_ID: env.APP_ID,
      MODE: env.MODE || 'dev',
      BASE_URL: env.BASE_URL,
      API_BASE_URI: env.API_BASE_URI
    },
    public: {
      env: {
        APP_ID: env.APP_ID,
        MODE: env.MODE || 'dev',
        BASE_URL: env.BASE_URL,
        API_BASE_URI: env.API_BASE_URI
      },
    }
  },

  ssr: true,
})
