<script setup lang="ts">
// Выбор дней недели. Наружу отдаёт номера дней в формате сервера: 0 —
// воскресенье … 6 — суббота; на экране порядок начинается с понедельника.
const props = withDefaults(defineProps<{ modelValue: number[] }>(), {
  modelValue: () => [],
})

const emit = defineEmits<{ 'update:modelValue': [value: number[]] }>()

// Порядок вывода: Пн..Сб, Вс — а значения остаются серверными (0 = Вс).
const ORDER = [1, 2, 3, 4, 5, 6, 0]

const toggle = (day: number) => {
  const set = new Set(props.modelValue || [])
  if (set.has(day)) set.delete(day)
  else set.add(day)
  emit('update:modelValue', [...set].sort((a, b) => a - b))
}

const active = (day: number) => (props.modelValue || []).includes(day)
</script>

<template lang="pug">
.weekday-picker
  button.day(
    v-for="day in ORDER"
    :key="day"
    type="button"
    :class="{ active: active(day) }"
    @click="toggle(day)"
  ) {{ IPN_WEEKDAYS[day] }}
</template>

<style lang="stylus" scoped>
.weekday-picker
  display flex
  flex-wrap wrap
  gap 0.35rem

.day
  min-width 2.6rem
  padding 0.35rem 0.5rem
  border 1px solid var(--color-main-border)
  border-radius 0.5rem
  background-color var(--color-surface)
  color var(--color-text-muted)
  font-size 0.85rem
  font-weight 600
  cursor pointer
  transition 0.15s ease
  &:hover
    border-color var(--color-main)
    color var(--color-text)
  &.active
    background-color var(--color-accent)
    border-color var(--color-accent)
    color var(--color-on-accent)
</style>
