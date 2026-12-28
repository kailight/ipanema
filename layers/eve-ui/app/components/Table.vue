<script setup>
const props = defineProps({
});

const update = (e) => {
  console.info('update')
  // emit('update:modelValue', !modelValue.value)
}

const breakpoint = useBreakpoint()
</script>

<template lang="pug">
table(:class="breakpoint")
  slot
</template>

<style lang="stylus" scoped>
$border = 1px solid var(--control-border-color)

table
  margin-top 1rem
  display table
  background-color none
  border $border
  width 100%
  border-radius 1rem
  :slotted(thead)
    th
      font-weight 600
      padding 0.5rem 0.2rem
      font-size var(--type-sm)
      color var(--color-text-muted)
      text-align left
      border-bottom $border
      &:first-of-type
        padding-left 1rem
  :slotted(tbody)
    td
      font-size var(--type-md)
      color var(--color-text)
      padding 0.2rem
      border-bottom $border
      &:first-of-type
        padding-left 1rem


table.mobile
:slotted(thead)
  th
    padding 0.4rem 0.2rem
    font-size var(--type-sm)
:slotted(tbody)
  td
    font-size var(--type-md)
    &:first-of-type
      padding-left 0.5rem
</style>
