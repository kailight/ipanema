<script setup>
import { normalizeControlScale } from '../../utils/controlScale'

const props = defineProps({
  type: {
    type: String,
    default: 'secondary'
  },
  disabled: {
    type: Boolean,
    default: false
  },
  rounded: {
    type: Boolean,
    default: true
  },
  scale: {
    type: [Number, String],
    default: 1
  }
});

const controlScale = computed(() => normalizeControlScale(props.scale))
const controlStyle = computed(() => ({
  '--control-scale': String(controlScale.value)
}))

const buttonClasses = computed( () => {
  return [props.type, props.rounded ? 'rounded' : ''].join(' ')
})
</script>

<template lang="pug">
button.control-scale(
  :class="buttonClasses"
  :style="controlStyle"
  :disabled="props.disabled ? true : false"
)
  slot
</template>

<style lang="stylus" scoped>
button
  box-sizing border-box
  min-height var(--control-height)
  padding var(--control-padding-y) var(--control-button-padding-x)
  font-size var(--control-font-size)
  line-height var(--control-line-height)
  font-family var(--font-family-main)
  font-weight 600
  letter-spacing 0.02em
  text-transform none
  cursor pointer
  outline 0
  width auto
  background-color var(--color-main)
  color var(--color-on-accent)
  border var(--control-border-width-base) solid var(--color-main)
  border-radius var(--control-radius)
  white-space nowrap
  transition background-color 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease, color 0.18s ease
  &:hover
    background-color var(--color-main-hover)
    border-color var(--color-main-hover)
    color var(--color-on-accent)
  &:focus
    box-shadow 0 0 0 3px var(--color-main-focus)
  &:disabled
    background-color var(--color-disabled)
    border-color var(--color-disabled)
    color var(--color-text-muted)
    cursor not-allowed
  &.rounded
    border-radius calc(var(--control-radius) * 1.5)
  &.primary
    background-color var(--color-accent)
    border-color var(--color-accent)
    color var(--color-on-accent)
  &.hollow
    background-color transparent
    color var(--color-main-text)
    border-color var(--color-main-border)
    &:hover
      background-color var(--color-main-soft)
      border-color var(--color-main)
      color var(--color-main-text)
  &.success
    background-color var(--color-success)
    border-color var(--color-success)
    color var(--color-on-accent)
    &:hover
      background-color var(--color-success-hl)
      border-color var(--color-success-hl)
  &.danger
    background-color var(--color-danger)
    border-color var(--color-danger)
    color var(--color-on-accent)
    &:hover
      filter brightness(1.08)
  &.cancel
    background-color var(--color-surface)
    border-color var(--color-main-border)
    color var(--color-text)
    &:hover
      background-color var(--color-main-soft)
      color var(--color-main-text)
  &.warning
    background-color var(--color-warning)
    border-color var(--color-warning)
    color var(--color-on-accent)
    &:hover
      filter brightness(1.08)
</style>
