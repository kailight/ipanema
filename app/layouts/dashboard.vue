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
    .page-area.theme-scope
      slot
  Toaster
</template>

<style lang="stylus" scoped>
#layout.dashboard
  // Кабинет держит ту же «закатную» палитру, что и витрина, и тёмную схему для
  // навигации: меню, шапка и нижняя панель остаются тёмными, а рабочая область
  // ниже переключается на светлую отдельно — через `.page-area`.
  color-scheme dark
  --color-main-h 18
  --color-main-s 72%
  --color-main-l 52%

  // Подложка навигации. eve-ui отдаёт эти два токена приложению: ими заданы
  // боковое меню, шапка и нижняя панель. Оба выводятся из основного тона, а
  // `-alt-hl` — тот же тон ступенью светлее: панель подразделов отделяется от
  // колонки, не уезжая в чужой цвет. Значения идут через unquote(): Stylus
  // иначе считает hsl() собственной функцией и падает на var() внутри.
  --background-color-alt unquote('hsl(var(--color-main-h), 14%, 10%)')
  --background-color-alt-hl unquote('hsl(var(--color-main-h), 16%, 20%)')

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
  margin-left 6rem
  min-height 100vh

// Рабочая область светлая. `color-scheme light` включает светлую половину
// light-dark()-пар eve-ui, поэтому поверхности, карточки и поля становятся
// светлыми без ручных значений. Класс `.theme-scope` обязателен: производные
// переменные объявлены на нём, а var() подставляется там, где он объявлен
// (layers/eve-ui/app/assets/css/calculated.css).
.page-area
  color-scheme light
  background-color var(--color-surface-muted)
  color var(--color-text)
  min-height calc(100vh - 4rem)
</style>
