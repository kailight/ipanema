<script setup lang="ts">
import { normalizeControlScale } from '../../utils/controlScale'

const props = defineProps({
  modelValue: {
    type: [Number, String],
    default: 0
  },
  min: {
    type: Number,
    default: 0
  },
  max: {
    type: Number,
    default: 100
  },
  step: {
    type: Number,
    default: 1
  },
  label: {
    type: String,
    default: ''
  },
  hint: {
    type: String,
    default: ''
  },
  suffix: {
    type: String,
    default: ''
  },
  format: {
    type: Function,
    required: false
  },
  showValue: {
    type: Boolean,
    default: true
  },
  disabled: {
    type: Boolean,
    default: false
  },
  scale: {
    type: [Number, String],
    default: 1
  },
  id: {
    type: String,
    default: ''
  },
  name: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['update:modelValue', 'change'])

// useId keeps the label/output linked to the input without an SSR/hydration
// mismatch, which a random id would cause.
const uid = useId()
const sliderId = computed(() => props.id || `slider-${uid}`)
const controlScale = computed(() => normalizeControlScale(props.scale))
const controlStyle = computed(() => ({
  '--control-scale': String(controlScale.value)
}))

const numericValue = computed(() => {
  const parsed = Number(props.modelValue)
  return Number.isFinite(parsed) ? parsed : props.min
})

const fill = computed(() => {
  const span = props.max - props.min
  if (span <= 0) {
    return 0
  }
  return Math.min(100, Math.max(0, ((numericValue.value - props.min) / span) * 100))
})

const displayValue = computed(() => {
  if (props.format) {
    return props.format(numericValue.value)
  }
  return `${numericValue.value}${props.suffix}`
})

const onInput = (event: Event) => {
  const value = Number((event.target as HTMLInputElement).value)
  emit('update:modelValue', value)
  emit('change', value)
}
</script>

<template lang="pug">
div.root.control-scale(
  :style="controlStyle"
  :class="[label ? 'labeled' : '', disabled ? 'is-disabled' : '']"
)
  .head(v-if="label || showValue")
    label(:for="sliderId" v-if="label") {{ label }}
    output(:for="sliderId" v-if="showValue") {{ displayValue }}
  input(
    type="range"
    :id="sliderId"
    :name="props.name"
    :min="props.min"
    :max="props.max"
    :step="props.step"
    :value="numericValue"
    :disabled="props.disabled"
    :style="{ '--slider-fill': fill + '%' }"
    @input="onInput"
  )
  .hint(v-if="hint") {{ hint }}
</template>

<style lang="stylus" scoped>
.root
  --slider-track-height calc(var(--font-size-base) * 0.4375 * var(--control-scale))
  --slider-thumb-size calc(var(--font-size-base) * 1.1875 * var(--control-scale))
  --slider-fill 0%
  width 100%

.head
  display flex
  align-items baseline
  justify-content space-between
  gap 0.5rem
  margin-bottom var(--control-gap)
  label
    font-weight 500
    font-size var(--control-label-font-size)
    color var(--control-label-color)
  output
    font-family var(--font-family-mono)
    font-size var(--control-label-font-size)
    color var(--color-accent-text)

input[type='range']
  appearance none
  -webkit-appearance none
  display block
  width 100%
  height var(--control-height)
  margin 0
  padding 0
  background transparent
  cursor pointer
  outline none

  &::-webkit-slider-runnable-track
    height var(--slider-track-height)
    border-radius 999px
    background linear-gradient(
      to right,
      var(--color-accent) 0 var(--slider-fill),
      var(--color-main-border) var(--slider-fill) 100%
    )

  &::-webkit-slider-thumb
    -webkit-appearance none
    width var(--slider-thumb-size)
    height var(--slider-thumb-size)
    margin-top calc((var(--slider-track-height) - var(--slider-thumb-size)) / 2)
    border 2px solid var(--color-surface)
    border-radius 50%
    background var(--color-accent)
    box-shadow 0 0 0 1px var(--color-main-border)
    transition transform 0.15s ease, box-shadow 0.15s ease

  &::-moz-range-track
    height var(--slider-track-height)
    border-radius 999px
    background var(--color-main-border)

  &::-moz-range-progress
    height var(--slider-track-height)
    border-radius 999px
    background var(--color-accent)

  &::-moz-range-thumb
    width var(--slider-thumb-size)
    height var(--slider-thumb-size)
    border 2px solid var(--color-surface)
    border-radius 50%
    background var(--color-accent)
    box-shadow 0 0 0 1px var(--color-main-border)

  &:hover:not(:disabled)
    &::-webkit-slider-thumb
      background var(--color-accent-hover)
    &::-moz-range-thumb
      background var(--color-accent-hover)

  &:focus-visible
    &::-webkit-slider-thumb
      box-shadow 0 0 0 3px var(--color-accent-focus)
    &::-moz-range-thumb
      box-shadow 0 0 0 3px var(--color-accent-focus)

  &:disabled
    cursor not-allowed
    opacity 0.55
    &::-webkit-slider-thumb
      background var(--color-disabled)
    &::-moz-range-thumb
      background var(--color-disabled)

.hint
  padding-top var(--control-gap)
  font-size var(--control-label-font-size)
  color var(--control-label-color)
</style>
