<template lang="pug">
.select-wrapper.control-scale(
  :class="rootClasses"
  :style="controlStyle"
)
  label(v-if="label") {{label}}
  .pseudo-select(ref="root" @click.prevent.self="togglePseudoOptions")
    | {{displayValue}}
    Icon.chevron(name="mdi:chevron-down")
    .pseudo-options(v-if="pseudoOptionsVisible")
      .pseudo-option(
        v-for="option in optionsWithDummyValue"
        @click.self.prevent="selectOption(option)"
        :class="selectedClass(option)"
      ) {{option.title}}
</template>

<script setup lang="ts">
import { normalizeControlScale } from '../utils/controlScale'

const props = defineProps({
  modelValue: {
    required: true
  },
  options: {
    required: true,
    type: Array
  },
  scale: {
    type: [Number, String],
    default: 1
  },
  label: {
    type: String,
    default: ''
  },
  blank: {
    type: Boolean,
    default: false,
    required: false
  },
  disabled: {
    type: Boolean,
    default: false,
    required: false
  }
});

const modelValue = toRef(props, 'modelValue')
const rawOptions = toRef(props, 'options')
const blank = toRef(props, 'blank')
const disabled = toRef(props, 'disabled')

const controlScale = computed(() => normalizeControlScale(props.scale))
const controlStyle = computed(() => ({
  '--control-scale': String(controlScale.value)
}))

const options = computed( () => {
  return rawOptions.value?.map( (option) => {
    if (typeof option === 'string') {
      return {
        title: option,
        value: option
      }
    }
    return option
  })
})

const optionsWithDummyValue = computed( () => {
  const opts = blank.value ? [{ title:'', value:null} ].concat( options.value ) : options.value
  return opts || []
})

const emit = defineEmits([
  'update:modelValue'
]);

const displayValue = ref('')
const pseudoOptionsVisible = ref(false)

const hidePseudoOptions = () => {
  pseudoOptionsVisible.value = false
}

const togglePseudoOptions = () => {
  if (!disabled.value) {
    pseudoOptionsVisible.value = !pseudoOptionsVisible.value
  }
}

const selectOption = (option) => {
  hidePseudoOptions()
  displayValue.value = option?.title || ''
  emit('update:modelValue', option?.value)
}

const selectedClass = (option) => {
  if (modelValue.value === option.value) {
    return 'selected'
  }
  return ''
}

const rootClasses = computed( () => {
  const classes = []
  if (disabled.value) {
    classes.push('disabled')
  }
  return classes
})

const root = ref(null)

watch(modelValue, () => {
  const defaultOption = optionsWithDummyValue.value.find( o => o.value === modelValue.value ) || { title: '', value: null }
  selectOption(defaultOption)
})

let closeOptionListListener
onMounted( () => {
  closeOptionListListener = window?.addEventListener('click', (e) => {
    if ( root.value && !root.value.contains(e.target as Node) ) {
      hidePseudoOptions()
    }
  })
  const defaultOption = optionsWithDummyValue.value.find( o => o.value === modelValue.value ) || { title: '', value: null }
  selectOption(defaultOption)
})

onUnmounted( () => {
  window.removeEventListener('click', closeOptionListListener)
})
</script>

<style lang="stylus" scoped>
.select-wrapper
  position relative
  width 100%
  text-align left !important

label
  display block
  margin-bottom var(--control-gap)
  font-weight 500
  font-size var(--control-label-font-size)
  color var(--control-label-color)

.pseudo-select
  // Containing block for the chevron; without it `top: 50%` measures the
  // wrapper (label + field) and the arrow sits too high.
  position relative
  box-sizing border-box
  display flex
  align-items center
  white-space nowrap
  width 100%
  line-height var(--control-line-height)
  padding var(--control-padding-y) var(--control-padding-right) var(--control-padding-y) var(--control-padding-x)
  font-size var(--control-font-size)
  font-weight 400
  font-family var(--font-family-main)
  background-color var(--control-background-color)
  border var(--control-border-width-base) solid var(--control-border-color)
  border-radius var(--control-radius)
  color var(--control-text-color)
  outline 0
  cursor pointer
  user-select none
  appearance none
  transition border-color 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease
  &:hover
    border-color var(--color-main-hover)
  &:focus
    border-color var(--color-main)
    box-shadow 0 0 0 3px var(--color-main-focus)
  &.disabled
    background-color var(--control-background-color)
    cursor not-allowed
  .chevron
    position absolute
    top 50%
    right var(--control-padding-x)
    transform translateY(-50%)
    font-size var(--control-arrow-size)
    line-height 1
    pointer-events none
    color var(--control-placeholder-color)

.pseudo-options
  z-index 100000
  padding-top 0
  width 100%
  position absolute
  top calc(100% + var(--control-gap))
  left 0
  overflow-y auto
  overflow-x hidden
  max-height 10rem
  background-color var(--color-surface)
  border var(--control-border-width-base) solid var(--control-border-color)
  border-radius var(--control-radius)
  box-shadow 0 8px 24px var(--color-shadow)
  font-size var(--control-font-size)
  &::-webkit-scrollbar
    cursor pointer
    width 0.5rem
    background-color var(--color-surface-muted)
  &::-webkit-scrollbar-thumb
    background-color var(--color-main-border)
    border-radius 1rem

.pseudo-option
  line-height var(--control-line-height)
  padding var(--control-padding-y) var(--control-padding-x)
  cursor pointer
  width 100%
  white-space nowrap
  overflow-x hidden
  text-overflow ellipsis
  user-select none
  &:hover
    background var(--color-main-soft)
    color var(--color-main-text)
  &.selected
    background var(--color-main-soft)
    color var(--color-main-text)
    font-weight 600

select
  display none !important
  visibility hidden !important
</style>
