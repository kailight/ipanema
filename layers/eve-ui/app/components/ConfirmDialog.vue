<script lang="ts" setup>
/**
 * Small confirmation dialog for destructive actions.
 *
 * It is Dialog plus a fixed footer: a light cancel button on the left and a
 * danger button on the right. The title defaults to "Warning" and the body is
 * either the `message` prop or the default slot, so a caller only has to pass
 * the sentence ("You are about to delete ...").
 *
 * Labels are plain props on purpose: the design-system layer has no
 * translations. Pass already-localized strings from the app.
 */
const props = withDefaults(defineProps<{
  modelValue: boolean
  title?: string
  message?: string
  cancelLabel?: string
  confirmLabel?: string
  /** Blocks both buttons while the action is running. */
  busy?: boolean
}>(), {
  title: 'Warning',
  message: '',
  cancelLabel: 'Cancel',
  confirmLabel: 'Delete',
  busy: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  confirm: []
  cancel: []
}>()

const close = () => emit('update:modelValue', false)

const cancel = () => {
  if (props.busy) return
  emit('cancel')
  close()
}

const confirm = () => {
  if (props.busy) return
  emit('confirm')
}
</script>

<template lang="pug">
Dialog(v-if="modelValue" :title="title" @close="cancel")
  p.confirm-message(v-if="message") {{ message }}
  slot
  template(#footer)
    EButton(type="cancel" :disabled="busy" @click="cancel") {{ cancelLabel }}
    EButton(type="danger" :disabled="busy" @click="confirm") {{ confirmLabel }}
</template>

<style lang="stylus" scoped>
.confirm-message
  margin 0
  max-width 30rem
  font-size var(--type-md)
  line-height 1.5
</style>
