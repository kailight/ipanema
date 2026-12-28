<script setup lang="ts">
// Бейдж статуса брони или оплаты. Тон задаётся явно или выводится из значения.
const props = withDefaults(defineProps<{
  text: string
  tone?: 'success' | 'warning' | 'danger' | 'muted' | 'accent'
}>(), {
  tone: 'muted',
})
</script>

<template lang="pug">
span.tag(:class="`tone-${props.tone}`") {{ props.text }}
</template>

<style lang="stylus" scoped>
.tag
  display inline-flex
  align-items center
  padding 0.15rem 0.6rem
  border-radius 999px
  font-size 0.75rem
  font-weight 600
  line-height 1.4
  white-space nowrap
  border 1px solid transparent

.tone-muted
  background-color var(--color-main-soft)
  color var(--color-text-muted)
  border-color var(--color-main-border)
.tone-success
  background-color unquote('color-mix(in oklab, var(--color-success) 22%, transparent)')
  color var(--color-success)
  border-color unquote('color-mix(in oklab, var(--color-success) 45%, transparent)')
.tone-warning
  background-color unquote('color-mix(in oklab, var(--color-warning) 22%, transparent)')
  color var(--color-warning)
  border-color unquote('color-mix(in oklab, var(--color-warning) 45%, transparent)')
.tone-danger
  background-color unquote('color-mix(in oklab, var(--color-danger) 22%, transparent)')
  color var(--color-danger)
  border-color unquote('color-mix(in oklab, var(--color-danger) 45%, transparent)')
.tone-accent
  background-color unquote('color-mix(in oklab, var(--color-accent) 22%, transparent)')
  color var(--color-accent)
  border-color unquote('color-mix(in oklab, var(--color-accent) 45%, transparent)')
</style>
