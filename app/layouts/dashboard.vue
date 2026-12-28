<script setup lang="ts">
// Каркас кабинета бизнеса (UX взят у /admin-panel в tainoadmin): тёмная палитра,
// иконочная колонка слева, верхняя плашка и место под нижнюю. Сторожевой
// middleware уже отсекает гостей, здесь только грузим бизнес для плашки.
const { load } = useBusiness()

const { data: business } = await useAsyncData('ipn-dashboard-business', () => load(), {
  // Плашка рисуется сразу, данные приходят после гидратации, если SSR их не отдал.
  default: () => null,
})

useHead({
  title: 'Кабинет — Ipanema',
})
</script>

<template lang="pug">
#layout.dashboard
  NuxtLoadingIndicator
  .bar-wrapper
    DashboardSidebar
  .main-content
    DashboardBar
    slot
  Toaster
</template>

<style lang="stylus" scoped>
#layout.dashboard
  // Кабинет держит ту же «закатную» палитру, что и витрина, и всегда тёмную
  // схему: плашки и карточки рассчитаны на неё.
  color-scheme dark
  --color-main-h 18
  --color-main-s 72%
  --color-main-l 52%

  font-size 1rem
  min-height 100vh
  background-color var(--color-surface-muted)
  color var(--color-text)

.bar-wrapper
  height 100vh
  width auto
  display flex
  justify-content flex-start
  align-items stretch
  position fixed
  top 0
  left 0
  z-index 900

.main-content
  font-size 1rem
  padding 0
  background-color var(--color-surface-muted)
  margin-left 6rem
  min-height 100vh
</style>
