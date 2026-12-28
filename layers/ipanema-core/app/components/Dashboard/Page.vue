<script lang="ts" setup>
/**
 * Обёртка страницы кабинета: отступы под фиксированные плашки (верхняя 4rem),
 * сетка содержимого и место под нижнюю плашку.
 */
const props = withDefaults(defineProps<{ grid?: boolean }>(), { grid: false })
</script>

<template lang="pug">
.dashboard-page(:class="{ grid: props.grid }")
  slot
</template>

<style lang="stylus" scoped>
.dashboard-page
  padding 6rem 2rem 5rem 2rem
  min-height 100vh
  align-content start
  align-items start
.dashboard-page.grid
  display grid
  grid-template-columns repeat(auto-fill, minmax(18rem, 1fr))
  gap 1rem
</style>
