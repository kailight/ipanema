<script>
// use normal <script> to declare options
export default {
  inheritAttrs: false
}
let counter = 0;
const uid = ref('uid'+counter)
counter++
</script>

<script setup>
import { normalizeControlScale } from '../utils/controlScale'

const props = defineProps({
  modelValue: {
    required: false
  },
  type: {
    default: 'text',
    required: false
  },
  label: {
    default: '',
    required: false
  },
  id: {
    default: '',
    required: false
  },
  scale: {
    type: [Number, String],
    default: 1,
    required: false
  },
  hint: {
    type: String,
    default: '',
    required: false
  },
  validator: {
    type: Function,
    required: false
  },
  fixer: {
    type: Function,
    required: false
  },
  placeholder: {
    type: String,
    required: false
  },
  disabled: {
    type: Boolean,
    default: false,
    required: false
  },
  name: {
      default: '',
      required: false
  }
});

const emit = defineEmits([
  'update:modelValue',
  'onBlur',
  'change'
]);

const error = ref('')
const hint = toRef(props,'hint')
const placeholder = toRef(props,'placeholder')
const disabled = toRef(props,'disabled')
const id = toRef(props,'id')

const controlScale = computed(() => normalizeControlScale(props.scale))
const controlStyle = computed(() => ({
  '--control-scale': String(controlScale.value)
}))

const validate = (newVal) => {
  if (props.validator) {
    const validationResult = props.validator(newVal)
    if (validationResult === true) {
      error.value = ''
      return true
    }
    error.value = validationResult
    return false
  }
}

const onBlur = (e) => {
  let newVal = e.target.value
  if (props.fixer) {
    newVal = props.fixer(newVal)
  }
  e.target.value = newVal
  const valid = validate(newVal)
  onUpdate(e)
}

const onChange = (e) => {
  console.info('onChange',e);
  let newVal = e.target.value
  if (props.fixer) {
    newVal = props.fixer(newVal)
  }
  e.target.value = newVal
  const valid = validate(newVal)
  emit('change', newVal)
}

const onFocus = (e) => {
  error.value = ''
}

const onUpdate = (e) => {
  let newVal = e.target.value
  const isArray = Array.isArray(props.modelValue)
  if (isArray) {
    newVal = newVal.split(',')
  }
  const valid = validate(newVal)
  emit('update:modelValue', newVal)
  emit('change', newVal)
}

const mv = toRef(props, 'modelValue')
const val = computed( () => {
  const v = mv.value
  if (v || v === 0 || v === '' || v === "0") {
    return v
  }
  return ''
})
</script>

<template lang="pug">
div.root.control-scale(:style="controlStyle")
  label(:for="id" v-if="label") {{label}}
  input(
    v-bind="$attrs"
    :value="val"
    :type="props.type"
    @focus="onFocus"
    @blur="onBlur"
    @input="onUpdate"
    :id="id"
    :disabled="disabled"
    :placeholder="placeholder"
    :class="[error ? 'has-error' : '', disabled ? 'disabled' : '']"
  )
  .error(v-if="error") {{error}}
  .hint(v-if="hint && !error") {{hint}}
</template>

<style lang="stylus" scoped>
input:-webkit-autofill,
input:-webkit-autofill:hover,
input:-webkit-autofill:focus,
input:-webkit-autofill:active
  -webkit-background-clip text
  -webkit-text-fill-color var(--control-text-color)
  transition background-color 5000s ease-in-out 0s
  box-shadow inset 0 0 20px 20px var(--control-background-color)
  font-size var(--control-font-size)
  font-weight 500
  font-family var(--font-family-main)

label
  display block
  margin-bottom var(--control-gap)
  font-weight 500
  font-size var(--control-label-font-size)
  color var(--control-label-color)

.root
  width 100%
  input
    box-sizing border-box
    line-height var(--control-line-height)
    padding var(--control-padding-y) var(--control-padding-x)
    font-size var(--control-font-size)
    font-weight 400
    font-family var(--font-family-main)
    background-color var(--control-background-color)
    border var(--control-border-width-base) solid var(--control-border-color)
    border-radius var(--control-radius)
    color var(--control-text-color)
    outline 0
    width 100%
    transition border-color 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease
    &::placeholder
      color var(--control-placeholder-color)
    &:hover
      border-color var(--color-main-hover)
    &:focus
      border-color var(--color-main)
      box-shadow 0 0 0 3px var(--color-main-focus)
      outline none
    &:disabled
      background-color var(--control-background-color)
      cursor not-allowed
    &.has-error
      border-color var(--color-danger)
      color var(--color-danger)
  .error
    padding-top var(--control-gap)
    margin-left 0
    font-size var(--control-label-font-size)
    color var(--color-danger)
    text-align left
  .hint
    text-align left
    padding-top var(--control-gap)
    margin-left 0
    font-size var(--control-label-font-size)
    color var(--control-label-color)

.disabled
  background-color var(--control-background-color) !important
  cursor not-allowed
</style>
