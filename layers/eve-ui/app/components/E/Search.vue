<template lang="pug">
.select-wrapper(:class="rootClasses")
  input.pseudo-select(ref="root" @input="filterOptions" @focus="filterOptions" :class="rootClasses" v-model="userInput")
  Icon.icon(name="mdi:search")
  .pseudo-options(v-if="pseudoOptionsVisible" :class="size")
    .pseudo-option(v-for="option in filteredOptions" @click.self.prevent="selectOption(option)" :class="selectedClass(option)") {{option.title}}
    // select(v-model="modelValue")
      option(v-for="option in optionsWithDummyValue" :value="option.value") {{option.title}}
</template>

<script setup lang="ts">
interface Option {
  value : string
  title : string
}

const props = defineProps({
  modelValue: {
    required: true
  },
  options: {
    required: true,
    type: Array
  },
  size: {
    default: 'md'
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

const emit = defineEmits([
  'update:modelValue'
]);

const modelValue = toRef(props, 'modelValue')
let   rawOptions = toRef(props, 'options')
const size       = toRef(props, 'size')
const blank      = toRef(props, 'blank')
const disabled   = toRef(props, 'disabled')
const label      = toRef(props, 'label')
const displayValue = ref('')

let options:ComputedRef<Array<Option>> = computed( () => {

  const sortedOptions = rawOptions.value?.sort( (a:any, b:any) => {
    return a.title.localeCompare(b.title)
  })

  return sortedOptions.map( (option:Option) => {
    if (typeof option === 'string') {
      return {
        title: option,
        value: option
      }
    }
    return option
  })

})

const userInput:Ref<string> = ref('')
const filteredOptions:Ref<Array<any>> = ref([])
const filterOptions = () => {
  const lowerCaseMV = userInput.value?.toLocaleLowerCase() || ''
  console.info('lowerCaseMV',lowerCaseMV)
  if (lowerCaseMV.length === 0) {
    showPseudoOptions()
  }
  filteredOptions.value = options.value.filter( (o:Option) => {
    return o.title.toLocaleLowerCase().includes(lowerCaseMV)
  })
  if (filteredOptions.value.length > 0) {
    showPseudoOptions()
  }
  if (filteredOptions.value.length === 0) {
    hidePseudoOptions()
    emit('update:modelValue', { value: '', title: userInput.value })
  }
  console.info('filteredOptions.value',filteredOptions.value)
}

const update = (e) => {
  console.info('update',e.target.value)
  const val = e.target.value
  if (disabled.value) return
  let option 
  option = options.value.find( o => o.value === val )
  if (!option) {
    option = { value: null, title: val }
  }
  emit('update:modelValue', option)
}

const pseudoOptionsVisible = ref(false)
const showPseudoOptions = () => {
  if (disabled.value) return
  pseudoOptionsVisible.value = true
}
const togglePseudoOptions = () => {
  if (!disabled.value)
    pseudoOptionsVisible.value = !pseudoOptionsVisible.value
}
const hidePseudoOptions = () => {
  pseudoOptionsVisible.value = false
}

const selectOption = (option:Option) => {
  console.info('selectOption',option, option.title)
  hidePseudoOptions()
  userInput.value = option?.title || '?'
  emit('update:modelValue', option)
}

const selectedClass = (option:Option) => {
  if (modelValue.value === option.value)
    return 'selected'
  else
    return ''
}

const rootClasses = computed( () => {
  let classes = []
  if (disabled.value)
    classes.push('disabled')
  if (size.value)
    classes.push(size.value)
  return classes
})

const root = ref(null)


// ++click outside listener code
let closeOptionListListener:any
onMounted( () => {
  closeOptionListListener = window?.addEventListener('click', (e) => {
    if ( root.value && !root.value.contains(e.target) ) {
      hidePseudoOptions()
    }
  })
})

onUnmounted( () => {
  window.removeEventListener('click', closeOptionListListener)
})
// --click outside listener code

watch( modelValue, (newVal:any) => {
  console.info('newVal',newVal)
  const matchingOption = options.value.find( (o:any) => {
    return o.value === newVal.value
  })
  const matchingTitle = matchingOption?.title;
  userInput.value = matchingTitle || newVal.title
})
</script>


<style lang="stylus" scoped>
.select-wrapper
  position relative
  width 100%
  text-align left !important
  --pseudo-select-height: 2rem

  &.sm
    label
      margin-bottom 0.3rem
      font-size var(--type-sm)

label
  display block
  margin-bottom 0.5rem
  font-weight 500
  padding 0.18rem
  color var(--control-label-color)

.pseudo-select, .pseudo-select:focus
  font-family var(--font-family-main)
  white-space nowrap
  width 100%
  font-size var(--type-md)
  position relative
  height var(--pseudo-select-height)
  background-color: var(--control-background-color) !important
  border-radius 0.2rem
  outline 0
  -webkit-appearance: none !important;
  appearance: none !important;
  padding-right 1.2rem
  line-height 2rem
  user-select none !important
  box-sizing border-box
  color var(--control-text-color)
  border 1px solid var(--control-border-color)
  font-weight 400
  &:focus
    border 1px solid var(--background-color-control-hl)
    outline none
  &.disabled
    background-color var(--control-background-color)
  &.lg
    line-height 2.2rem
    padding 0 0.3rem 0 0.6rem
    border-radius 0.2rem
    font-size var(--type-md)
    height 2.2rem
    .pseudo-options
      top 2.2rem
  &.md
    line-height 2.6rem
    border-radius 0.5rem
    font-size var(--type-sm)
    height 2.6rem
    padding-left 1rem
    .pseudo-options
      top 2.4rem
  &.sm
    border-radius 0
    font-size var(--type-sm)
    height 1.8rem
    padding-left 0.5rem
    line-height 1.8rem
    .pseudo-options
      top 1.9rem


.pseudo-options
  z-index 100000
  padding-top 0
  width 100%
  position absolute
  border 1px solid var(--control-border-color)
  // top $pseudo-select-height
  top 2.2rem
  left 0
  overflow-y scroll
  overflow-x hidden
  max-height 10rem
  background-color var(--control-background-color)
  &.sm
    font-size var(--type-sm)
    top 1.7rem
    .pseudo-option
      min-height 1rem
      padding 0.1rem 0 0 0.5rem
  &::-webkit-scrollbar
    cursor pointer
    width 0.6rem
    background-color var(--control-disabled-background-color)
  &::-webkit-scrollbar-track
    -webkit-box-shadow inset 0 0 2px var(--color-shadow)
    background-color var(--control-disabled-background-color)
  &::-webkit-scrollbar-thumb
    background-color var(--color-main)
    border 1px solid var(--color-main-hover)
.pseudo-option
  min-height 1.9rem
  cursor pointer
  line-height 1.9rem
  padding 0.15rem 0.5rem
  width 100%
  white-space nowrap
  overflow-x hidden
  user-select none
  &:hover
    background var(--background-color-control-hl2)
    color var(--color-on-accent)
  &.selected
    background var(--background-color-control-hl)
    color var(--color-on-accent)

.icon
  color var(--control-text-color)
  position absolute
  right 0.5rem
  top 0.4rem
  pointer-events none
</style>
