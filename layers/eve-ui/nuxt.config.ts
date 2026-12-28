import { createResolver } from '@nuxt/kit'

const { resolve } = createResolver(import.meta.url)

export default defineNuxtConfig({
  compatibilityDate: '2026-06-01',
  alias: {
    '#eve-ui': resolve('.')
  },
  components: {
    dirs: [resolve('./app/components')]
  },
  modules: [
    '@vueuse/nuxt',
    '@nuxt/icon'
  ],
  css: [
    resolve('./app/assets/css/base.css'),
    resolve('./app/assets/css/calculated.css'),
    resolve('./app/assets/css/design-system.styl'),
    'quill/dist/quill.snow.css'
  ],
  ssr: true
})
