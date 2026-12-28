<script lang="ts" setup>
// Подвал публичной страницы. Взят из nvibes (левая колонка с копирайтом, правая
// с контактами) и переведён на русский.
//
// На поддомене тенанта подвал показывает сам бизнес и его контакты: ссылки на
// разделы лендинга и контакты Ipanema там неуместны.
const breakpoint = useBreakpoint()
const { businessView, business } = usePublicBusinessCard()
const year = new Date().getFullYear()

const brand = computed(() => (businessView.value ? (business.value?.name || '') : 'Ipanema'))
const note = computed(() => (businessView.value
  ? (business.value?.contacts?.address || 'Онлайн-бронирование залов')
  : 'Система онлайн-аренды залов: расписание, тарифы и брони в одном окне.'))
const email = computed(() => (
  businessView.value ? (business.value?.contacts?.email || '') : 'hello@ipanema.app'
))
const phone = computed(() => (
  businessView.value ? (business.value?.contacts?.phone || '') : '+7 000 000-00-00'
))
const phoneHref = computed(() => `tel:${phone.value.replace(/[^+\d]/g, '')}`)
</script>

<template lang="pug">
footer.inview(:class="breakpoint")
  .left
    .brand-area
      .brand {{ brand }}
      .brand-note {{ note }}
    .copy-area &copy; {{ brand }} {{ year }}
  .right
    .contacts-area
      a(v-if="email" :href="`mailto:${email}`" target="_blank")
        Icon(name="mdi:envelope")
        | {{ email }}
      a(v-if="phone" :href="phoneHref" target="_blank")
        Icon(name="mdi:phone")
        | {{ phone }}
      .links(v-if="!businessView")
        NuxtLink(to="/#features") Возможности
        NuxtLink(to="/#how") Как это работает
        NuxtLink(to="/#start") Подключение
      .copy-area-mobile &copy; {{ brand }} {{ year }}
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
