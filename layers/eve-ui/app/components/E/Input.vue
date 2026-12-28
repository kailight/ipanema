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
import { normalizeControlScale } from '../../utils/controlScale'

const props = defineProps({
  modelValue: {
    required: false
  },
  tabindex: {
    required: false,
    default: 0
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
  autocomplete: {
    type: String,
    default: 'off',
    required: false
  },
  locale: {
    type: String,
    default: 'en',
    required: false
  },
  name: {
    default: '',
    required: false
  },
  whitelistedDaysOfWeek: {
    default: [],
    required: false
  },
  blacklistedDates: {
    default: [],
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
// The label uses `for`, so the control needs an id even when the caller did not
// pass one; without it the label is decorative and the field is unnamed.
const autoId = useId()
const id = computed(() => props.id || autoId)
const showCalendar = ref(false)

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
  if (props.type === 'calendar') {
    showCalendar.value = false
  }
  e.target.value = newVal
  validate(newVal)
  onUpdate(e)
}

const onChange = (e) => {
  let newVal = e.target.value
  if (props.fixer) {
    newVal = props.fixer(newVal)
  }
  e.target.value = newVal
  validate(newVal)
  emit('change', newVal)
}

const onFocus = (e) => {
  error.value = ''
  if (props.type === 'calendar') {
    setTimeout( () => {
      showCalendar.value = true
    }, 100)
  }
}

const onUpdate = (e) => {
  let newVal = e.target.value
  const isArray = Array.isArray(props.modelValue)
  if (isArray) {
    newVal = newVal.split(',')
  }
  validate(newVal)
  emit('update:modelValue', newVal)
  emit('change', newVal)
}

const mv = toRef(props, 'modelValue')
const val = computed({
  get() {
    const v = mv.value
    if (v || v === 0 || v === '' || v === "0") {
      return v
    }
    return ''
  },
  set(newVal) {
    emit('update:modelValue', newVal)
    emit('change', newVal)
    return true
  }
})
</script>

<template lang="pug">
div.root.control-scale(
  :style="controlStyle"
  :class="label ? 'labeled' : ''"
)
  label(:for="id" v-if="label") {{label}}
  .field
    input(
      v-if="props.type !== 'calendar'"
      v-bind="$attrs"
      :value="val"
      :type="props.type"
      :autocomplete="props.autocomplete"
      @focus="onFocus"
      @blur="onBlur"
      @input="onUpdate"
      :id="id"
      :disabled="disabled"
      :placeholder="placeholder"
      :class="[error ? 'has-error' : '', disabled ? 'disabled' : '']"
    )
    input.calendar-input(
      v-if="props.type === 'calendar'"
      @focus.stop.prevent="onFocus"
      :value="val"
      :id="id"
      :disabled="disabled"
      :class="[error ? 'has-error' : '', disabled ? 'disabled' : '']"
    )
    Icon.icon-cal(v-if="props.type === 'calendar'" name="mdi:calendar")
    ECalendar.calendar-pop(
      :locale="props.locale"
      :whitelistedDaysOfWeek="props.whitelistedDaysOfWeek"
      :blacklistedDates="props.blacklistedDates"
      v-if="props.type === 'calendar' && showCalendar"
      v-model="val"
      @update:modelValue="(newVal) => { val = newVal; showCalendar = false }"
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
  font-weight 400
  font-family var(--font-family-main)
  color var(--control-text-color)

label
  display block
  margin-bottom var(--control-gap)
  font-weight 500
  font-size var(--control-label-font-size)
  color var(--control-label-color)

.root
  position relative
  width 100%
  .field
    position relative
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
      background-color var(--control-disabled-background-color)
      cursor not-allowed
    &.calendar-input
      padding-right calc(var(--control-padding-x) + var(--control-icon-size) + var(--control-gap))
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
  .icon-cal
    position absolute
    top 50%
    right var(--control-padding-x)
    transform translateY(-50%)
    color var(--control-placeholder-color)
    font-size var(--control-icon-size)
    pointer-events none

.calendar-pop
  position absolute
  top calc(100% + var(--control-gap))
  left 0
  z-index 1100
  width 100%

.disabled
  background-color var(--control-disabled-background-color) !important
  cursor not-allowed
</style>
