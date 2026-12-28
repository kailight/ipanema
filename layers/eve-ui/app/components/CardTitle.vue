<script lang="ts" setup>
const breakpoint = useBreakpoint()
</script>

<template lang="pug">
h3(:class="breakpoint")
  slot
</template>

<style lang="stylus" scoped>
h3
  font-size var(--type-xl)
  font-weight 700
  color var(--color-main-text)

h3.tablet
  font-size var(--type-lg)
  font-weight 600
</style>