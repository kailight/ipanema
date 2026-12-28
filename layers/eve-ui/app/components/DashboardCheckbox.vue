<script setup>
import { normalizeControlScale } from '../utils/controlScale'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  disabled: {
    type: Boolean,
    default: false
  },
  scale: {
    type: [Number, String],
    default: 1
  },
});
const emit = defineEmits([
  'update:modelValue',
  'update'
])

const controlScale = computed(() => normalizeControlScale(props.scale))
const controlStyle = computed(() => ({
  '--control-scale': String(controlScale.value)
}))

const update = () => {
  if (props.disabled) return
  const checked = !props.modelValue
  emit('update:modelValue', checked)
  emit('update', checked)
}
</script>

<template lang="pug">
label.checkbox.control-scale(
  :style="controlStyle"
  :class="{ disabled: props.disabled }"
  @click="update"
)
  .enabled(v-if="props.modelValue")
    .icon-wrapper
      Icon.icon(name="mdi:check")
  .disabled(v-if="!props.modelValue")
  slot
</template>

<style lang="css" scoped>
.icon {
  color: var(--color-surface);
  font-size: calc(var(--type-xs) * var(--control-scale));
  font-weight: 600;
  width: 100%;
  height: 100%;
}
.icon-wrapper {
  display: inline-flex;
  width: 100%;
  height: 100%;
  justify-content: center;
  align-items: center;
}
div.enabled {
  margin-right: var(--control-gap);
  display: inline-block;
  border: var(--control-border-width-base) solid var(--color-accent);
  width: var(--control-font-size);
  height: var(--control-font-size);
  background-color: var(--color-accent);
  border-radius: calc(0.15rem * var(--control-scale));
}
div.disabled {
  margin-right: var(--control-gap);
  border: var(--control-border-width-base) solid var(--control-border-color);
  display: inline-block;
  height: var(--control-font-size);
  width: var(--control-font-size);
  border-radius: calc(0.15rem * var(--control-scale));
}
label {
  display: inline-block;
  user-select: none;
  padding: calc(0.2rem * var(--control-scale));
  cursor: pointer;
  font-size: var(--control-font-size);
  color: var(--color-text-muted);
}
label.disabled {
  cursor: default;
  opacity: 0.6;
}
</style>
