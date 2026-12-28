<!-- /layers/eve-ui/app/components/E/Editor.vue -->
<script lang="ts" setup>
import { ref, computed, watch, onMounted } from 'vue'
import { QuillyEditor } from 'vue-quilly'
import type Quill from 'quill'
// quill css imported globally in [root]/layers/eve-ui/nuxt.config.ts
// import 'quill/dist/quill.snow.css'

const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  },
  active: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['update:modelValue'])

let quill: Quill | undefined
const editorRef = ref<InstanceType<typeof QuillyEditor>>()
const editorInitialized = ref(false)

// Handle structural \n string conversion and clean Quill's &nbsp; entities
const internalHtml = computed({
  get: () => {
    if (!props.modelValue) return ''
    const trimmed = props.modelValue.trim()
    if (trimmed.startsWith('<')) {
      return trimmed.replace(/>\s+</g, '><')
    }
    return '<p>' + trimmed.replace(/\n/g, '</p><p>') + '</p>'
  },
  set: (newValue) => {
    const cleaned = newValue
        .replace(/&nbsp;/g, ' ')
        .replace(/\u00A0/g, ' ')
        .replace(/<p><\/p>/g, '')
    emit('update:modelValue', cleaned)
  }
})

const initEditor = async () => {
  if (editorInitialized.value) return
  const { default: QuillClass } = await import('quill')

  setTimeout(() => {
    quill = editorRef.value?.initialize(QuillClass)
    editorInitialized.value = true
  }, 10)
}

onMounted(() => {
  if (props.active) {
    initEditor()
  }
})

// Initialize Quill when toggled open after mount (no immediate: true for SSR safety)
watch(() => props.active, (isActive) => {
  if (isActive && !editorInitialized.value) {
    initEditor()
  }
})

// Production-ready professional toolbar with link and blockquote capabilities
const options = ref({
  theme: 'snow',
  modules: {
    toolbar: [
      ['bold', 'italic', 'link', 'blockquote'],
      [{ list: 'ordered' }, { list: 'bullet' }],
      ['clean']
    ]
  }
})
</script>

<template lang="pug">
  .cv-editor-container(v-show="active")
    ClientOnly
      QuillyEditor(
        ref="editorRef"
        v-model="internalHtml"
        :options="options"
        :is-semantic-html-model="true"
      )
</template>

<style lang="stylus" scoped>
.ql-snow
  background-color var(--control-background-color)
  font-family var(--font-family-main)
  color var(--control-text-color)

// Quill ships a light toolbar with dark icons (#444 strokes on a white bar).
// Map its chrome to the control tokens so the editor follows the sheet; the
// hover/active blue stays as Quill's own feedback.
:deep(.ql-toolbar.ql-snow)
  background-color unquote('color-mix(in oklab, var(--control-background-color), var(--control-text-color) 5%)')
  border-color var(--control-border-color)
:deep(.ql-container.ql-snow)
  border-color var(--control-border-color)
:deep(.ql-snow .ql-stroke)
  stroke var(--control-text-color)
:deep(.ql-snow .ql-fill)
:deep(.ql-snow .ql-stroke.ql-fill)
  fill var(--control-text-color)
:deep(.ql-snow .ql-picker)
  color var(--control-text-color)
:deep(.ql-editor.ql-blank::before)
  color var(--control-placeholder-color)
:deep(.ql-snow .ql-editor blockquote)
  border-left-color var(--control-border-color)
:deep(.ql-snow .ql-editor code)
:deep(.ql-snow .ql-editor .ql-code-block-container)
  background-color var(--color-surface-muted)
:deep(.ql-snow .ql-tooltip)
  background-color var(--control-background-color)
  border-color var(--control-border-color)
  color var(--control-text-color)
  box-shadow 0 8px 24px var(--color-shadow)

:deep(.ql-editor)
  p
    margin-top 0.5rem
    margin-bottom 0.5rem
// .ql-editor
//  word-wrap break-word
//  overflow-wrap anywhere // Forces long unbroken strings/URLs to wrap
//  word-break break-word
</style>