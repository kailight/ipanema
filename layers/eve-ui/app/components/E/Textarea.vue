<script setup>
import { normalizeControlScale } from '../../utils/controlScale'

const props = defineProps({
  modelValue: {
    required: true
  },
  disabled: {
    type: Boolean,
    default: false,
    required: false
  },
  readonly: {
    type: Boolean,
    default: false,
    required: false
  },
  scale: {
    type: [Number, String],
    default: 1,
    required: false
  },
  label: {
    type: String,
    default: '',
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
  rows: {
    type: Number,
    default: 5,
    required: false
  },
  id: {
    type: String,
    default: '',
    required: false
  }
});

const emit = defineEmits([
  'update:modelValue'
]);

const error = ref('')
const label = toRef(props,'label')
const hint = toRef(props,'hint')
const disabled = toRef(props,'disabled')
// The label element needs a matching id; Textarea had neither, so the field was
// announced without a name.
const autoId = useId()
const id = computed(() => props.id || autoId)

const controlScale = computed(() => normalizeControlScale(props.scale))
const controlStyle = computed(() => ({
  '--control-scale': String(controlScale.value)
}))

const update = (e) => {
  if (props.readonly) return
  emit('update:modelValue', e.target.value)
}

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
  validate(newVal)
  update(e)
}

const onFocus = (e) => {
  error.value = ''
}
</script>

<template lang="pug">
div.root.control-scale(:style="controlStyle")
  ELabel(v-if="label" :scale="controlScale" :for="id") {{label}}
  textarea(
    :value="modelValue"
    :id="id"
    @input="update"
    @blur="onBlur"
    @focus="onFocus"
    :rows="rows"
    :disabled="disabled"
    :readonly="readonly"
    :class="readonly ? 'readonly' : ''"
  )
  .error(v-if="error") {{error}}
  .hint(v-if="hint && !error") {{hint}}
</template>

<style lang="stylus" scoped>
.root
  width 100%
  textarea
    box-sizing border-box
    width 100%
    min-height calc(var(--control-height) * 2)
    padding var(--control-padding-y) var(--control-padding-x)
    font-size var(--control-font-size)
    // Multiline copy needs looser lines than a single field.
    line-height calc(var(--control-font-size) * 1.5)
    font-family var(--font-family-main)
    background-color var(--control-background-color)
    border var(--control-border-width-base) solid var(--control-border-color)
    border-radius var(--control-radius)
    color var(--control-text-color)
    outline 0
    resize vertical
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
      background-color var(--control-disabled-background-color)
      cursor not-allowed
    // Read-only output (code snippets, generated values) stays on the normal
    // control surface and keeps its text selectable.
    &.readonly
      cursor text
      user-select text
  .error
    padding-top var(--control-gap)
    margin-left 0
    font-size var(--control-label-font-size)
    color var(--color-danger)
  .hint
    padding-top var(--control-gap)
    margin-left 0
    font-size var(--control-label-font-size)
    color var(--control-label-color)
</style>
