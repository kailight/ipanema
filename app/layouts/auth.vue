<script setup lang="ts">
// Простой каркас для входа и онбординга: одна колонка по центру, без витринной
// шапки. Тема — та же «закатная», что и в кабинете.
//
// Если страница передала слот `side` (например, подсказка с демо-телефонами на
// странице входа), каркас становится двухколоночным: форма слева, подсказка справа.
useHead({ title: 'Вход — Ipanema' })
</script>

<template lang="pug">
#layout.auth
  Toaster
  .auth-wrap
    NuxtLink.brand(to="/")
      span.brand-dot
      span Ipanema
    .auth-cols(:class="{ 'with-side': Boolean($slots.side) }")
      .auth-card
        slot
      aside.auth-side(v-if="$slots.side")
        slot(name="side")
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

.auth-cols
  width 100%
  display flex
  flex-direction column
  align-items center
  gap 1.5rem

.auth-cols.with-side
  flex-direction row
  align-items flex-start
  justify-content center

.auth-card
  width 100%
  max-width 26rem

.auth-side
  width 100%
  max-width 18rem

@media (max-width: 780px)
  .auth-cols.with-side
    flex-direction column
    align-items center
</style>
