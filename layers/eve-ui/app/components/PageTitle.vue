<script lang="ts" setup>
</script>

<template lang="pug">
.page-title-area
  h3
    slot
</template>

<style lang="stylus" scoped>
.page-title-area
  position fixed
  top 3rem
  height 3rem
  width 100%
  background-color var(--color-main-soft)
h3
  margin 0
  font-size var(--type-xl)
  line-height 2rem
  font-weight 600
  text-align center
  width 100%
  color var(--color-text)
</style>