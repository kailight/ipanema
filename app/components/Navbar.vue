<script lang="ts" setup>
// Публичный навбар. Взят из проекта nvibes (логотип, пульт темы в кружке справа).
//
// Две роли:
// - основная площадка (лендинг SaaS) — бренд Ipanema, ссылки на разделы и
//   кнопка «Начать бесплатно»;
// - поддомен бизнеса (`example.localhost`, fallback `/b/<slug>`) — бренд
//   бизнеса, без ссылок лендинга и без кнопки регистрации. Пульт темы остаётся.
const route = useRoute()
const breakpoint = useBreakpoint()
const { businessView, business } = usePublicBusinessCard()

const { scheme } = useSiteTheme()
// Иконка показывает схему, на которую переключишься: солнце на тёмной, луна на светлой.
const themeIcon = computed(() => (
  scheme.value === 'dark' ? 'mdi:white-balance-sunny' : 'mdi:weather-night'
))

const themeMenu = ref(false)
const themeArea = ref<HTMLElement | null>(null)
const themeToggle = ref<HTMLButtonElement | null>(null)
onClickOutside(themeArea, () => { themeMenu.value = false })
const closeThemeMenu = () => {
  themeMenu.value = false
  nextTick(() => { themeToggle.value?.focus() })
}

const menuOpen = ref(false)

const links = [
  { href: '/#features', label: 'Возможности' },
  { href: '/#how', label: 'Как это работает' },
  { href: '/#start', label: 'Подключение' },
]

// Публичная часть бизнеса: поддомен или запасной путь `/b/<slug>`.
const brand = computed(() => (
  businessView.value ? (business.value?.name || 'Бронирование залов') : 'Ipanema'
))
const tagline = computed(() => (
  businessView.value ? 'бронирование залов онлайн' : 'система аренды залов'
))
const showLanding = computed(() => !businessView.value)

const goHome = (event: MouseEvent) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
  if (route.path !== '/') return
  event.preventDefault()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template lang="pug">
#navbar.theme-scope(:class="breakpoint")
  nav
    NuxtLink(to="/" @click="goHome").logo-wrapper
      .site-title
        span.line1 {{ brand }}
        span.line2 {{ tagline }}
    .links-area(v-if="showLanding")
      NuxtLink(v-for="link in links" :key="link.href" :to="link.href").nav-link {{ link.label }}
    .stuff-area
      .theme-area(ref="themeArea" @keydown.esc="closeThemeMenu")
        button.theme-toggle(
          ref="themeToggle"
          type="button"
          aria-haspopup="true"
          :aria-expanded="themeMenu"
          aria-label="Настройки темы"
          title="Настройки темы"
          @click.stop="themeMenu = !themeMenu"
        )
          Icon(:name="themeIcon")
        ThemeMenu(v-if="themeMenu")
      Button.cta(v-if="showLanding" type="primary" @click="navigateTo('/#how')") Начать бесплатно
      button.burger(
        v-if="showLanding"
        type="button"
        :aria-expanded="menuOpen"
        aria-label="Меню"
        @click.stop="menuOpen = !menuOpen"
      )
        Icon(:name="menuOpen ? 'mdi:close' : 'mdi:menu'")
  .mobile-menu(v-if="showLanding && menuOpen")
    NuxtLink(v-for="link in links" :key="link.href" :to="link.href" @click="menuOpen = false").mobile-link {{ link.label }}
</template>

<style lang="stylus" scoped>
#navbar
  position fixed
  top 0
  left 0
  z-index 999
  width 100%
  height var(--navbar-height)
  display flex
  justify-content center
  align-items center
  color var(--color-text)
  background-color var(--color-surface)
  border-bottom 1px solid var(--color-main-border)
  // Публичный навбар держит тёмную «шаль» даже в светлой схеме: он лежит поверх
  // фотографии в герое, а `.theme-scope` заново выводит токены под своим
  // `color-scheme`. Оттенок и контраст посетителя при этом проходят с <html>.
  &.theme-scope
    color-scheme dark
    --color-main-l 52%
  a
    text-decoration none
  nav
    width calc(100vw - 4rem)
    display flex
    justify-content space-between
    align-items center
    gap 1.5rem
    margin 1rem
    .logo-wrapper
      display flex
      align-items center
      gap 1rem
      color var(--color-text)
      .site-title
        display flex
        flex-direction column
        line-height 1.05
        .line1
          font-size 1.35rem
          font-weight 700
          letter-spacing 0.14em
          text-transform uppercase
          color var(--color-main-text)
        .line2
          font-size 0.7rem
          font-weight 400
          letter-spacing 0.08em
          color var(--color-text-muted)
    .links-area
      display flex
      align-items center
      gap 1.75rem
      margin-left auto
      .nav-link
        font-size 0.95rem
        color var(--color-text-muted)
        transition color 0.2s
        &:hover
          color var(--color-text)
    .stuff-area
      display flex
      align-items center
      gap 1rem
  .theme-area
    position relative
    display flex
    align-items center
    .theme-toggle
      display inline-flex
      align-items center
      justify-content center
      width 2.2rem
      height 2.2rem
      padding 0
      border 1px solid var(--color-main-border)
      border-radius 50%
      background-color transparent
      color var(--color-text-muted)
      font-size 1.2rem
      cursor pointer
      transition color 0.2s, border-color 0.2s, background-color 0.2s
      &:hover
        color var(--color-main-text)
        border-color var(--color-main)
        background-color var(--color-main-soft)
      &:focus-visible
        outline 2px solid var(--color-main)
        outline-offset 2px
      &[aria-expanded="true"]
        color var(--color-main-text)
        border-color var(--color-main)
  .burger
    display none
    align-items center
    justify-content center
    width 2.2rem
    height 2.2rem
    padding 0
    border 1px solid var(--color-main-border)
    border-radius 0.6rem
    background-color transparent
    color var(--color-text)
    font-size 1.4rem
    cursor pointer

.mobile-menu
  position fixed
  top var(--navbar-height)
  left 0
  right 0
  z-index 998
  display flex
  flex-direction column
  padding 0.5rem 1rem 1rem
  background-color var(--color-surface)
  border-bottom 1px solid var(--color-main-border)
  .mobile-link
    padding 0.85rem 0.25rem
    color var(--color-text)
    border-bottom 1px solid var(--color-main-border)
    &:last-child
      border-bottom none

#navbar.mobile,
#navbar.smobile
  nav
    width calc(100vw - 2rem)
    .links-area
      display none
    .cta
      display none
    .burger
      display inline-flex

#navbar.tablet
  nav
    .links-area
      gap 1.25rem
      .nav-link
        font-size 0.9rem

.subnav-note
  color var(--color-text-muted)
</style>
