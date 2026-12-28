<template lang="pug">
pre
  code
    slot
</template>

<style lang="stylus">
pre
  display block
  width 100%
  min-width 0
  max-width 80vw
  margin 0
  overflow-x auto
code
  display block
  padding 0.3rem
  font-size var(--type-sm)
  white-space pre
  box-sizing border-box
</style>
