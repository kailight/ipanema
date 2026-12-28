<script lang="ts">
// use normal <script> to declare inheritAttrs
export default {
  inheritAttrs: false
}
</script>

<script lang="ts" setup>
import type { Ref } from "vue";

const props = defineProps({
  modelValue: {
    required: false
  },
  placeholder: {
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
  }
})

const modelValue = toRef(props,'modelValue')
const emit = defineEmits(['update:modelValue'])
const onUpdate = (newValue:any) => {
  console.info('onUpdate',modelValue);
  emit('update:modelValue', newValue)
}

const { id, options } = toRefs(props)
</script>

<template lang="pug">
.root(:class="props.class")
  Label(:for="id" v-if="label") {{label}}
  Input(
    :id="id"
    @update:modelValue="onUpdate"
    v-if="['text','password','email','number','date','phone'].includes(type)"
    :modelValue="modelValue"
    :hint="note"
    :type="type"
    :placeholder="placeholder"
    :disabled="disabled"
    :min="props.min"
    :max="props.max"
  )
  Select(
    @update="onUpdate"
    v-if="['select'].includes(type)"
    :modelValue="modelValue"
    :options="options"
  )
</template>

<style lang="stylus">
.root
  display flex
  flex-direction column
  gap 0.2rem
</style>
