<script lang="ts" setup>
const props = defineProps({
  label: {
    type: String,
    default: ''
  },
  mono: {
    type: Boolean,
    default: true
  },
  spacing: {
    type: String,
    default: 'sm'
  }
})

const classes = computed( () => [
  props.mono ? 'eyebrow-mono' : 'eyebrow-sans',
  props.spacing === 'none' ? '' : `eyebrow-spacing-${props.spacing}`
])
</script>

<template lang="pug">
.eyebrow(:class="classes")
  slot {{ label }}
</template>

<style lang="stylus" scoped>
.eyebrow
  color var(--eyebrow-color, var(--color-main-text))
  font-size var(--type-sm)
  letter-spacing 0.12em
  text-transform uppercase

.eyebrow-mono
  font-family var(--font-family-mono)

.eyebrow-sans
  font-family var(--font-family-main)
  font-weight 700

.eyebrow-spacing-sm
  margin-bottom 0.75rem

.eyebrow-spacing-md
  margin-bottom 1rem
</style>
