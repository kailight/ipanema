<script lang="ts">
// use normal <script> to declare inheritAttrs
export default {
  inheritAttrs: false
}
</script>

<script lang="ts" setup>
import type { Ref } from "vue";
import { normalizeControlScale } from '../../utils/controlScale'

const props = defineProps({
  modelValue: {
    required: false
  },
  tabindex: {
    required: false,
    default: 0
  },
  placeholder: {
    required: false
  },
  autocomplete: {
    required: false
  },
  type: {
    required: false,
    default: 'text',
  },
  options: {
    required: false,
    default: [],
  },
  id: {
    required: false,
    default: 'uid'
  },
  label: {
    required: false,
    default: ''
  },
  note: {
    required: false,
    default: ''
  },
  disabled: {
    required: false,
    default: false
  },
  class: {
    required: false,
    default: ''
  },
  min: {
    required: false,
    default: 0
  },
  max: {
    required: false,
    default: 99
  },
  scale: {
    type: [Number, String],
    required: false,
    default: 1
  }
})

const modelValue = toRef(props,'modelValue')
const emit = defineEmits(['update:modelValue'])
const onUpdate = (newValue:any) => {
  emit('update:modelValue', newValue)
}

const controlScale = computed(() => normalizeControlScale(props.scale))
const controlStyle = computed(() => ({
  '--control-scale': String(controlScale.value)
}))

const { id, options } = toRefs(props)
</script>

<template lang="pug">
.root.control-scale(
  :class="props.class"
  :style="controlStyle"
)
  ELabel(:for="id" v-if="label" :scale="controlScale") {{label}}
  EInput(
    :id="id"
    @update:modelValue="onUpdate"
    v-if="['text','password','email','number','date','phone','time'].includes(type)"
    :modelValue="modelValue"
    :hint="note"
    :type="type"
    :autocomplete="autocomplete"
    :placeholder="placeholder"
    :disabled="disabled"
    :min="props.min"
    :max="props.max"
    :scale="controlScale"
  )

  ESelect(
    @update:modelValue="onUpdate"
    v-if="['select'].includes(type)"
    :modelValue="modelValue"
    :options="options"
    :scale="controlScale"
  )

  ESearch(
    @update:modelValue="onUpdate"
    v-if="['search'].includes(type)"
    :modelValue="modelValue"
    :options="options"
  )

  ETextarea(
    @update:modelValue="onUpdate"
    v-if="['textarea'].includes(type)"
    :modelValue="modelValue"
    :scale="controlScale"
  )
</template>

<style lang="stylus">
.root
  display flex
  flex-direction column
  gap 0.2rem
</style>
