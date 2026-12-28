<script setup>
import { normalizeControlScale } from '../utils/controlScale'

const props = defineProps({
  for: {
    type: String,
    required: false
  },
  type: {
    type: String,
    default: ''
  },
  scale: {
    type: [Number, String],
    default: 1,
    required: false
  }
})

const for4 = toRef(props,'for')
const type = toRef(props,'type')
const controlScale = computed(() => normalizeControlScale(props.scale))
const controlStyle = computed(() => ({
  '--control-scale': String(controlScale.value)
}))
const classes = computed(() => type.value)
</script>

<template>
<label
  class="control-scale"
  :class="classes"
  :for="for4"
  :style="controlStyle"
>
  <slot></slot>
</label>
</template>

<style lang="stylus" scoped>
label
  display inline-block
  font-weight 600
  font-size var(--control-label-font-size)
  margin-bottom var(--control-gap)
  cursor pointer
  user-select none
  color var(--control-label-color)
</style>
