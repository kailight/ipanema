<script lang="ts" setup>
const { config } = useApp()
const { language } = useUser()

useHead({
  htmlAttrs: {
    lang: computed(() => String(language.value?.id || 'ru')),
  },
  title: computed(() => config.value?.site?.title || 'Ipanema'),
  link: [
    { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
  ],
  meta: [
    {
      name: 'description',
      content: computed(() => config.value?.site?.description || ''),
    },
    {
      name: 'viewport',
      content: 'width=device-width, initial-scale=1.0',
    },
  ],
})

await useApp().init()
</script>

<template lang="pug">
NuxtLayout
  NuxtPage
</template>
