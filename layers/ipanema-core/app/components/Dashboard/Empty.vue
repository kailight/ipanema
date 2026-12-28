<script setup lang="ts">
// Пустое состояние списка: иконка, пояснение и необязательное действие в слоте.
withDefaults(defineProps<{
  icon?: string
  title: string
  text?: string
}>(), {
  icon: 'mdi:inbox-outline',
  text: '',
})
</script>

<template lang="pug">
.empty
  Icon.empty-icon(:name="icon")
  .empty-title {{ title }}
  p.empty-text(v-if="text") {{ text }}
  .empty-action
    slot
</template>

<style lang="stylus" scoped>
.empty
  display flex
  flex-direction column
  align-items center
  justify-content center
  gap 0.5rem
  padding 3rem 1rem
  text-align center
  color var(--color-text-muted)

.empty-icon
  font-size 3rem
  color var(--color-main-border)

.empty-title
  font-size var(--type-lg)
  font-weight 600
  color var(--color-text)

.empty-text
  margin 0
  max-width 30rem
  font-size var(--type-sm)
  line-height 1.5

.empty-action
  margin-top 0.75rem
</style>
