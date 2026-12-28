<script setup lang="ts">
// Типовая форма в диалоге: заголовок, поля в слоте и пара «Отмена / Сохранить»
// в подвале. Экономит повторение каркаса Dialog в каждой странице кабинета.
const props = withDefaults(defineProps<{
  modelValue: boolean
  title: string
  confirmLabel?: string
  cancelLabel?: string
  busy?: boolean
  danger?: boolean
  width?: string
}>(), {
  confirmLabel: 'Сохранить',
  cancelLabel: 'Отмена',
  busy: false,
  danger: false,
  width: '34rem',
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  confirm: []
}>()

const close = () => emit('update:modelValue', false)
</script>

<template lang="pug">
Dialog(
  v-if="props.modelValue"
  :title="props.title"
  :body-style="{ minWidth: props.width }"
  @close="close"
)
  slot
  template(#footer)
    EButton(type="cancel" :disabled="props.busy" @click="close") {{ props.cancelLabel }}
    EButton(
      :type="props.danger ? 'danger' : 'primary'"
      :disabled="props.busy"
      @click="emit('confirm')"
    ) {{ props.confirmLabel }}
</template>
