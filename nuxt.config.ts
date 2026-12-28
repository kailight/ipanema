// https://nuxt.com/docs/api/configuration/nuxt-config

import { createResolver } from '@nuxt/kit'

const env = process.env
const { resolve } = createResolver(import.meta.url)

export default defineNuxtConfig({
  compatibilityDate: '2026-06-01',

  // Security level for eve-core. 9 means scrypt password hashes, server-side
  // sessions in the `sessions` collection and an HTTP-only cookie. See
  // layers/eve-core/server/utils/securityLevel.ts for the full contract.
  securityLevel: 9,

  // Ipanema keeps its own copies of the eve layers so the app can be deployed on
  // its own. They are copied from the Somatrix app, which follows the same stack
  // as nvibes and Handshake; keep them in sync manually.
  extends: [
    './layers/eve-ui',
    './layers/eve-core',
  ],

  alias: {
    '#types': resolve('./layers/eve-core/shared/types'),
    '#this': resolve('./'),
    '#eve-core': resolve('./layers/eve-core'),
  },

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

  // eve-ui's useBreakpoint reads these names through nuxt-viewport. The
  // defaults below match the breakpoints the layer was written against.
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
