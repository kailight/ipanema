<template lang="pug">
.hint
  Icon.icon(name="mdi:information-outline")
  div
    slot
</template>

<style lang="stylus" scoped>
.hint
  --color var(--color-accent)
  grid-column 1/-1
  border-left 3px solid var(--color)
  font-size var(--type-sm)
  padding-left 1rem
  display flex
  justify-content flex-start
  gap 0.5rem
  margin-bottom 0.8rem
  color var(--color-text-muted)
  .icon
    flex 0 0 auto
    font-size 1rem
    margin-top 0.15rem
    color var(--color)
</style>
