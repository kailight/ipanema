<script lang="ts" setup>
// Компактный поповер темы: сверху схема, ниже оттенок, насыщенность и контраст
// текста. Видимых подписей нет — спектральная дорожка и градиент от фона к
// чернилам сами объясняют ползунки; `aria-label` оставляет их названными для
// скринридера. Компонент взят из проекта nvibes и приведён к русскому языку.
const { scheme, hue, saturation, contrast, setScheme, resetTheme } = useSiteTheme()
</script>

<template lang="pug">
.theme-menu
  .scheme-switch
    button.scheme-option(
      type="button"
      :class="{ active: scheme === 'light' }"
      :aria-pressed="scheme === 'light'"
      aria-label="Светлая тема"
      title="Светлая тема"
      @click="setScheme('light')"
    )
      Icon(name="mdi:white-balance-sunny")
    button.scheme-option(
      type="button"
      :class="{ active: scheme === 'dark' }"
      :aria-pressed="scheme === 'dark'"
      aria-label="Тёмная тема"
      title="Тёмная тема"
      @click="setScheme('dark')"
    )
      Icon(name="mdi:weather-night")
    button.scheme-option.reset-option(
      type="button"
      aria-label="Сбросить тему"
      title="Сбросить тему"
      @click="resetTheme"
    )
      Icon(name="mdi:backup-restore")
  input.hue-slider(
    v-model.number="hue"
    type="range"
    min="0"
    max="360"
    step="1"
    aria-label="Основной оттенок"
    :aria-valuetext="`${hue} градусов`"
  )
  input.sat-slider(
    v-model.number="saturation"
    type="range"
    min="0"
    max="100"
    step="1"
    aria-label="Насыщенность"
    :aria-valuetext="`${saturation}%`"
  )
  input.contrast-slider(
    v-model.number="contrast"
    type="range"
    min="0"
    max="100"
    step="1"
    aria-label="Контраст текста"
    :aria-valuetext="`${contrast}%`"
  )
</template>

<style lang="stylus" scoped>
.theme-menu
  position absolute
  top calc(100% + 0.6rem)
  right 0
  z-index 1010
  width 12.5rem
  max-width calc(100vw - 1rem)
  display flex
  flex-direction column
  gap 0.75rem
  padding 0.75rem
  background var(--color-card-background)
  border 1px solid var(--color-main-border)
  border-radius 0.9rem
  box-shadow 0 0.6rem 1.6rem var(--color-shadow)

.scheme-switch
  display grid
  grid-template-columns 1fr 1fr 2rem
  gap 0.35rem
  .scheme-option
    display flex
    align-items center
    justify-content center
    height 2rem
    padding 0
    border 1px solid var(--color-main-border)
    border-radius 0.55rem
    background transparent
    color var(--color-text-muted)
    font-size 1.15rem
    cursor pointer
    transition color 0.15s, border-color 0.15s, background-color 0.15s
    &:hover
      color var(--color-text)
      border-color var(--color-main)
    &:focus-visible
      outline 2px solid var(--color-main)
      outline-offset 2px
    &.active
      background var(--color-main)
      border-color var(--color-main)
      color var(--color-on-main)
  .reset-option
    color var(--color-text-muted)

input[type="range"]
  -webkit-appearance none
  appearance none
  width 100%
  height 0.55rem
  margin 0
  border-radius 999px
  outline none
  cursor pointer
  &::-webkit-slider-thumb
    -webkit-appearance none
    appearance none
    width 1rem
    height 1rem
    border-radius 50%
    background var(--color-surface)
    border 2px solid var(--color-text)
    box-shadow 0 1px 3px var(--color-shadow)
    cursor grab
  &::-moz-range-thumb
    width 1rem
    height 1rem
    border-radius 50%
    background var(--color-surface)
    border 2px solid var(--color-text)
    box-shadow 0 1px 3px var(--color-shadow)
    cursor grab
  &::-moz-range-track
    background transparent
  &:focus-visible
    outline 2px solid var(--color-main)
    outline-offset 3px

// Полный спектр 0-360, чтобы ползунок оттенка читался как цветовое колесо.
.hue-slider
  background linear-gradient(90deg,
    hsl(0, 85%, 55%),
    hsl(30, 85%, 55%),
    hsl(60, 85%, 55%),
    hsl(90, 85%, 55%),
    hsl(120, 85%, 55%),
    hsl(150, 85%, 55%),
    hsl(180, 85%, 55%),
    hsl(210, 85%, 55%),
    hsl(240, 85%, 55%),
    hsl(270, 85%, 55%),
    hsl(300, 85%, 55%),
    hsl(330, 85%, 55%),
    hsl(360, 85%, 55%))

// Серый → полная насыщенность на живом оттенке; светлота зафиксирована на 55%.
.sat-slider
  background unquote("linear-gradient(90deg, hsl(var(--color-main-h), 0%, 55%), hsl(var(--color-main-h), 100%, 55%))")

// От фона к самым сильным чернилам — тот диапазон, которым управляет ползунок.
.contrast-slider
  background unquote("linear-gradient(90deg, var(--color-surface), light-dark(hsl(var(--color-main-h), 12%, 8%), hsl(var(--color-main-h), 12%, 98%)))")
</style>
