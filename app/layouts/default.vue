<script setup lang="ts">
// Public shell. Only the eve-ui theme inputs are set here; every surface and
// ink is derived in the layer.
useHead({
  htmlAttrs: {
    style: 'color-scheme: light;',
  },
})
</script>

<template lang="pug">
#layout.default
  main.main
    slot
  Toaster
</template>

<style lang="stylus" scoped>
#layout.default
  color-scheme light
  /* Placeholder accent; the real palette is a product decision. */
  --color-main-h 205
  --color-main-s 60%
  --color-main-l 38%
  --color-accent-shift 0
  --theme-contrast 58
  --font-size-base 17px
  --space-scale 1

  display flex
  flex-direction column
  min-height 100vh
  max-width 100%
  overflow-x clip
  background-color var(--color-surface-muted)
  color var(--color-text)

.main
  flex 1 1 auto
  width 100%
</style>
