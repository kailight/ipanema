<script setup lang="ts">
// Публичный каркас: тема посетителя ставится на <html>, чтобы фон страницы и
// всплывающие элементы следовали одной палитре; шапка, контент и подвал — в
// обычном потоке.
const { scheme, hue, saturation, contrast } = useSiteTheme()

const themeStyle = computed(() => [
  `color-scheme:${scheme.value}`,
  `--color-main-h:${hue.value}`,
  // Светлой «шаль» нужен более тёмный основной цвет: eve-ui красит им заголовки,
  // ссылки и акценты, а 52% на белом не даёт контраста. 26% держит любой оттенок
  // выше AA. Тёмная схема оставляет исходные 52%.
  `--color-main-s:${saturation.value}%`,
  `--color-main-l:${scheme.value === 'light' ? '26%' : '52%'}`,
  `--theme-contrast:${contrast.value}`,
].join(';'))

useHead({
  htmlAttrs: { style: themeStyle },
})
</script>

<template lang="pug">
#layout.default
  Navbar
  Toaster
  main.main
    slot
  Footer
</template>

<style lang="stylus" scoped>
#layout.default
  // Высота шапки из этого слоя; её читают фиксированный Navbar и отступ контента.
  --navbar-height 4rem

  display flex
  flex-direction column
  min-height 100vh
  max-width 100%
  overflow-x clip
  background-color var(--color-surface-muted)
  color var(--color-text)

.main
  flex 1 1 auto
  width 100%
</style>
