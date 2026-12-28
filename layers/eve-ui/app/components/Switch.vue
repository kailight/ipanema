<script setup>
import { normalizeControlScale } from '../utils/controlScale'

const props = defineProps({
  modelValue: {
    default: false
  },
  scale: {
    type: [Number, String],
    default: 1
  },
  // Accessible name. A switch with its own slotted text can leave this empty and
  // still be announced, but a bare switch (no text inside) needs it.
  label: {
    type: String,
    default: ''
  },
  disabled: {
    type: Boolean,
    default: false
  }
});

const modelValue = toRef(props,'modelValue')

const controlScale = computed(() => normalizeControlScale(props.scale))
const controlStyle = computed(() => ({
  '--control-scale': String(controlScale.value)
}))

const emit = defineEmits([
  'update:modelValue'
]);

// role="switch" is a div, so it needs its own keyboard handling and state.
const update = () => {
  if (props.disabled) return
  emit('update:modelValue', !modelValue.value)
}
</script>

<template lang="pug">
.switch-wrapper.control-scale(
  role="switch"
  :class="[modelValue ? 'checked' : '', disabled ? 'is-disabled' : '']"
  :style="controlStyle"
  :tabindex="disabled ? -1 : 0"
  :aria-checked="modelValue ? 'true' : 'false'"
  :aria-label="label || undefined"
  :aria-disabled="disabled ? 'true' : undefined"
  @click="update"
  @keydown.space.prevent="update"
  @keydown.enter.prevent="update"
)
  .switch-label
    slot
  .switch-background
    .switch-circle
</template>

<style lang="stylus" scoped>
.switch-wrapper
  display inline-flex
  flex-direction row
  column-gap var(--control-gap)
  align-items center
  cursor pointer
  border-radius calc(var(--control-switch-height) / 2)
  &:focus-visible
    outline 2px solid var(--color-main)
    outline-offset 3px
  &.is-disabled
    cursor not-allowed
    opacity 0.55
    &:focus-visible
      outline 0
  .switch-label
    user-select none
    font-size var(--control-font-size)
    color var(--control-label-color)
  .switch-background
    background-color var(--color-main-border)
    width var(--control-switch-width)
    height var(--control-switch-height)
    position relative
    border-radius calc(var(--control-switch-height) / 2)
    transition 0.18s ease
    .switch-circle
      position absolute
      top calc((var(--control-switch-height) - var(--control-switch-knob)) / 2)
      left calc((var(--control-switch-height) - var(--control-switch-knob)) / 2)
      transition 0.18s ease
      width var(--control-switch-knob)
      height var(--control-switch-knob)
      background-color var(--color-surface)
      border-radius 50%
      box-shadow 0 1px 3px var(--color-shadow)
  &.checked
    .switch-background
      background-color var(--color-accent)
      .switch-circle
        left calc(var(--control-switch-width) - var(--control-switch-knob) - ((var(--control-switch-height) - var(--control-switch-knob)) / 2))

input
  display none
</style>
