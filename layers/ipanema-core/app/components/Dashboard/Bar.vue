<script lang="ts" setup>
/**
 * Верхняя плашка кабинета: слева — бизнес и роль вошедшего, по центру —
 * название текущей страницы, справа — ссылка на публичную страницу брони.
 */
const { pageTitle } = useDashboard()
const { _ } = useApp()
const { business, role, publicPath } = useBusiness()

const roleLabel = computed(() => (role.value === 'owner' ? 'владелец' : 'сотрудник'))
</script>

<template lang="pug">
.bar.theme-scope
  .l
    .identity
      strong.name {{ business?.name || 'Кабинет' }}
      span.slug {{ business?.slug }} · {{ roleLabel }}
  h2 {{ _(pageTitle) }}
  .r
    NuxtLink.public-link(v-if="publicPath" :to="publicPath" target="_blank")
      Icon(name="mdi:open-in-new")
      span Публичная страница
</template>

<style lang="stylus" scoped>
// Плашка — часть навигации кабинета: остаётся тёмной даже под светлой рабочей
// областью, поэтому держит собственную тёмную схему. Класс `.theme-scope`
// обязателен — производные переменные (в том числе ink `--color-text`)
// объявлены на нём, а var() подставляется там, где объявлен, и без класса
// текст унаследовал бы тёмный ink светлой схемы кабинета.
.bar
  color-scheme dark
  position fixed
  top 0
  left 6rem
  right 0
  min-height 4rem
  display grid
  grid-template-columns 4fr 4fr 4fr
  background-color var(--background-color-alt)
  // Верхняя плашка всегда выше диалогов, чтобы её элементы оставались кликабельны.
  z-index 1500
  font-size 1rem
  color var(--color-text)

h2
  margin 0
  font-size var(--type-2xl)
  line-height 4rem
  font-weight 600
  text-align center
  width 100%
  overflow hidden
  white-space nowrap
  text-overflow ellipsis
  color var(--color-text)

.l
  display flex
  justify-content flex-start
  padding-left 1rem
  align-items center
  gap 0.6rem
  font-size var(--type-sm)
  min-width 0

.identity
  display flex
  align-items center
  gap 0.5rem
  min-width 0
  .name
    font-weight 600
    white-space nowrap
    overflow hidden
    text-overflow ellipsis
  .slug
    color var(--color-text-muted)
    white-space nowrap

.r
  display flex
  justify-content flex-end
  align-items center
  padding-right 1rem

.public-link
  display inline-flex
  align-items center
  gap 0.4rem
  min-height 2rem
  padding 0 0.75rem
  color var(--color-text)
  border var(--control-border-width-base) solid var(--color-main-border)
  border-radius var(--control-border-radius)
  font-size var(--type-sm)
  font-weight 600
  text-decoration none
  white-space nowrap
  &:hover
    border-color var(--color-accent)
</style>
