<script lang="ts" setup>
// Подвал публичной страницы. Взят из nvibes (левая колонка с копирайтом, правая
// с контактами) и переведён на русский.
const breakpoint = useBreakpoint()
const year = new Date().getFullYear()
</script>

<template lang="pug">
footer.inview(:class="breakpoint")
  .left
    .brand-area
      .brand Ipanema
      .brand-note Система онлайн-аренды залов: расписание, тарифы и брони в одном окне.
    .copy-area &copy; Ipanema {{ year }}
  .right
    .contacts-area
      a(href="mailto:hello@ipanema.app" target="_blank")
        Icon(name="mdi:envelope")
        | hello@ipanema.app
      a(href="tel:+70000000000" target="_blank")
        Icon(name="mdi:phone")
        | +7 000 000-00-00
      .links
        NuxtLink(to="/#features") Возможности
        NuxtLink(to="/#how") Как это работает
        NuxtLink(to="/#start") Подключение
      .copy-area-mobile &copy; Ipanema {{ year }}
</template>

<style lang="stylus" scoped>
footer
  position relative
  width 100%
  display flex
  justify-content space-between
  align-items flex-end
  gap 2rem
  padding 2.5rem 2rem
  background-color var(--color-surface-muted)
  border-top 1px solid var(--color-main-border)
  color var(--color-text)
  font-weight 300

.left, .right
  display flex
  flex-direction column

.left
  gap 1.5rem
  .brand
    font-size 1.2rem
    font-weight 700
    letter-spacing 0.14em
    text-transform uppercase
    color var(--color-main-text)
  .brand-note
    max-width 24rem
    margin-top 0.5rem
    color var(--color-text-muted)
    font-size 0.9rem
    line-height 1.5

.copy-area
  color var(--color-text-muted)
  font-size 0.85rem

.contacts-area
  display flex
  flex-direction column
  align-items flex-end
  gap 0.9rem
  font-size 0.95rem
  a
    display inline-flex
    align-items center
    gap 0.5rem
    color var(--color-text)
    text-decoration none
    &:hover
      color var(--color-main-text)
  .links
    display flex
    gap 1.25rem
    margin-top 0.5rem
    a
      color var(--color-text-muted)
      font-size 0.9rem
      &:hover
        color var(--color-main-text)
  .copy-area-mobile
    display none

footer.mobile,
footer.smobile
  flex-direction column
  align-items flex-start
  padding 2rem 1.25rem
  .left
    gap 1rem
  .contacts-area
    align-items flex-start
    .links
      flex-wrap wrap
  .copy-area
    display none
  .copy-area-mobile
    display block
    color var(--color-text-muted)
    font-size 0.85rem
</style>
