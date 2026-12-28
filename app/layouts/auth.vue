<script setup lang="ts">
// Простой каркас для входа и онбординга: одна колонка по центру, без витринной
// шапки. Тема — та же «закатная», что и в кабинете.
useHead({ title: 'Вход — Ipanema' })
</script>

<template lang="pug">
#layout.auth
  Toaster
  .auth-wrap
    NuxtLink.brand(to="/")
      span.brand-dot
      span Ipanema
    .auth-card
      slot
</template>

<style lang="stylus" scoped>
#layout.auth
  color-scheme dark
  --color-main-h 18
  --color-main-s 72%
  --color-main-l 52%

  min-height 100vh
  display flex
  flex-direction column
  align-items center
  justify-content center
  padding 3rem 1.25rem
  background radial-gradient(ellipse at 50% 0%, unquote('color-mix(in oklab, var(--color-main) 22%, transparent)') 0%, transparent 60%), var(--color-surface-muted)
  color var(--color-text)

.brand
  display inline-flex
  align-items center
  gap 0.6rem
  margin-bottom 1.5rem
  font-size 1.4rem
  font-weight 700
  letter-spacing 0.16em
  text-transform uppercase
  text-decoration none
  color var(--color-text)
  .brand-dot
    width 0.7rem
    height 0.7rem
    border-radius 50%
    background-color var(--color-main)

.auth-card
  width 100%
  max-width 26rem
</style>
