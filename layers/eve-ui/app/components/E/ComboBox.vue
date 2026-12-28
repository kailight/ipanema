<script setup lang="ts">
import { normalizeControlScale } from '../../utils/controlScale'

// Filterable dropdown: the field is a text input, the list narrows as the user
// types and the chosen title becomes the value. Used where a plain `ESelect`
// would be too long to scan (hotels, animals, cities, ...).
interface Option {
  value: string
  title: string
}

const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  },
  options: {
    type: Array as () => (Option | string)[],
    required: true
  },
  label: {
    type: String,
    default: ''
  },
  placeholder: {
    type: String,
    default: ''
  },
  hint: {
    type: String,
    default: ''
  },
  id: {
    type: String,
    default: ''
  },
  minChars: {
    type: Number,
    default: 1
  },
  maxResults: {
    type: Number,
    default: 8
  },
  disabled: {
    type: Boolean,
    default: false
  },
  scale: {
    type: [Number, String],
    default: 1
  },
  teleportTo: {
    type: String,
    default: '#layout'
  }
})

const emit = defineEmits(['update:modelValue', 'select'])

const uid = useId()
const fieldId = computed(() => props.id || `combo-${uid}`)
const listId = computed(() => `${fieldId.value}-list`)

const controlScale = computed(() => normalizeControlScale(props.scale))
const controlStyle = computed(() => ({
  '--control-scale': String(controlScale.value)
}))

const normalizedOptions = computed<Option[]>(() =>
  (props.options || []).map(option => (
    typeof option === 'string' ? { title: option, value: option } : option
  ))
)

const open = ref(false)
const active = ref(-1)
const trigger = ref<HTMLElement | null>(null)
const optionsLayer = ref<HTMLElement | null>(null)

const { style: layerStyle } = useFloatingOptions(trigger, open)

const query = computed(() => String(props.modelValue || '').trim().toLowerCase())

const matches = (option: Option, needle: string) =>
  option.title.toLowerCase().includes(needle)

const filtered = computed(() => {
  if (query.value.length < props.minChars) return []
  return normalizedOptions.value
    .filter(option => matches(option, query.value))
    .slice(0, props.maxResults)
})

const showList = computed(() => open.value && filtered.value.length > 0)

const showOptions = () => {
  if (props.disabled) return
  open.value = filtered.value.length > 0
}

const hideOptions = () => {
  open.value = false
  active.value = -1
}

const onInput = (event: Event) => {
  const value = (event.target as HTMLInputElement).value
  active.value = -1
  emit('update:modelValue', value)
  // The prop updates on the next tick, so decide from the typed value instead
  // of the still-stale computed list.
  const needle = value.trim().toLowerCase()
  open.value = needle.length >= props.minChars
    && normalizedOptions.value.some(option => matches(option, needle))
}

const choose = (option: Option) => {
  emit('select', option)
  emit('update:modelValue', option.title)
  hideOptions()
}

const move = (step: number) => {
  const total = filtered.value.length
  if (!total) return
  active.value = (active.value + step + total) % total
}

const onKeydown = (event: KeyboardEvent) => {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    if (!showList.value) {
      showOptions()
      active.value = event.key === 'ArrowDown' ? 0 : filtered.value.length - 1
      return
    }
    move(event.key === 'ArrowDown' ? 1 : -1)
    return
  }
  if (event.key === 'Enter' && showList.value && active.value >= 0) {
    event.preventDefault()
    choose(filtered.value[active.value])
    return
  }
  if (event.key === 'Escape') {
    hideOptions()
  }
}

// Delay closing so a click on an option lands before blur hides the list.
const onBlur = () => {
  setTimeout(hideOptions, 150)
}

// The list is teleported, so outside clicks have to be checked separately.
let outsideListener: ((event: Event) => void) | undefined
onMounted(() => {
  outsideListener = (event: Event) => {
    const target = event.target as Node
    if (trigger.value?.contains(target)) return
    if (optionsLayer.value?.contains(target)) return
    hideOptions()
  }
  window?.addEventListener('click', outsideListener)
})

onUnmounted(() => {
  if (outsideListener) window?.removeEventListener('click', outsideListener)
})
</script>

<template lang="pug">
.combo.control-scale(
  :style="controlStyle"
  :class="disabled ? 'disabled' : ''"
)
  ELabel(v-if="label" :for="fieldId" :scale="controlScale") {{label}}
  .field(ref="trigger")
    input(
      :id="fieldId"
      type="text"
      autocomplete="off"
      spellcheck="false"
      role="combobox"
      aria-autocomplete="list"
      :aria-expanded="showList ? 'true' : 'false'"
      :aria-controls="listId"
      :aria-activedescendant="showList && active >= 0 ? listId + '-' + active : undefined"
      :value="modelValue"
      :placeholder="placeholder"
      :disabled="disabled"
      @input="onInput"
      @focus="showOptions"
      @blur="onBlur"
      @keydown="onKeydown"
    )
    Icon.icon-combo(name="mdi:chevron-down")
    Teleport(v-if="showList" :to="teleportTo")
      .combo-options.control-scale(
        ref="optionsLayer"
        :style="[layerStyle, controlStyle]"
      )
        ul(:id="listId" role="listbox")
          li(
            v-for="(option, index) in filtered"
            :key="option.value"
            :id="listId + '-' + index"
            role="option"
            :aria-selected="index === active ? 'true' : 'false'"
            :class="{ active: index === active }"
            @mousedown.prevent="choose(option)"
          ) {{ option.title }}
  .hint(v-if="hint") {{hint}}
</template>

<style lang="stylus" scoped>
.combo
  width 100%
  text-align left

.field
  position relative

input
  box-sizing border-box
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
  transition border-color 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease
  &::placeholder
    color var(--control-placeholder-color)
  &:hover
    border-color var(--color-main-hover)
  &:focus
    border-color var(--color-main)
    box-shadow 0 0 0 3px var(--color-main-focus)
  &:disabled
    background-color var(--control-disabled-background-color)
    cursor not-allowed

.icon-combo
  position absolute
  top 50%
  right var(--control-padding-x)
  transform translateY(-50%)
  font-size var(--control-arrow-size)
  line-height 1
  pointer-events none
  color var(--control-placeholder-color)

.disabled
  cursor not-allowed

.hint
  padding-top var(--control-gap)
  font-size var(--control-label-font-size)
  color var(--control-label-color)

.combo-options
  position fixed
  z-index 100000
  overflow-y auto
  overflow-x hidden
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
  ul
    margin 0
    padding 0
    list-style none

.combo-options li
  line-height var(--control-line-height)
  padding var(--control-padding-y) var(--control-padding-x)
  cursor pointer
  width 100%
  white-space nowrap
  overflow-x hidden
  text-overflow ellipsis
  user-select none
  color var(--control-text-color)
  &:hover
    background var(--color-main-soft)
    color var(--color-main-text)
  &.active
    background var(--color-main-soft)
    color var(--color-main-text)
    font-weight 600
</style>
