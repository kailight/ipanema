<script setup lang="ts">
// Карточка-показатель для обзора кабинета: иконка, число, подпись.
const props = withDefaults(defineProps<{
  icon?: string
  label: string
  value: string | number
  hint?: string
  tone?: 'default' | 'accent' | 'success' | 'warning'
}>(), {
  icon: 'mdi:chart-box-outline',
  hint: '',
  tone: 'default',
})
</script>

<template lang="pug">
Card(type="alpha").stat(:class="`tone-${tone}`")
  .stat-top
    Icon.stat-icon(:name="props.icon")
    .stat-value {{ props.value }}
  .stat-label {{ props.label }}
  .stat-hint(v-if="props.hint") {{ props.hint }}
</template>

<style lang="stylus" scoped>
.stat
  display flex
  flex-direction column
  gap 0.35rem

.stat-top
  display flex
  align-items center
  justify-content space-between
  gap 0.75rem

.stat-icon
  font-size 1.6rem
  color var(--color-main-text)

.stat-value
  font-size clamp(1.6rem, 3vw, 2.2rem)
  font-weight 700
  line-height 1.1

.stat-label
  font-size var(--type-sm)
  font-weight 600

.stat-hint
  font-size 0.8rem
  color var(--color-text-muted)

.tone-accent .stat-icon
  color var(--color-accent)
.tone-success .stat-icon
  color var(--color-success)
.tone-warning .stat-icon
  color var(--color-warning)
</style>
