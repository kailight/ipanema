<script lang="ts" setup>

</script>

<template lang="pug">
.controls-wrapper
  slot
</template>

<style lang="stylus" scoped>
.controls-wrapper
  display flex
  flex-direction row
  gap 1rem

:slotted(div)
  display flex
  flex-direction row
  justify-content flex-start
  align-items center
  max-width: 14rem
</style>
