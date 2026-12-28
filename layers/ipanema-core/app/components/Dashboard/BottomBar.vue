<script lang="ts" setup>
/**
 * Нижняя плашка кабинета: три зоны (left / center / right) и слот по умолчанию,
 * который тоже попадает в правую зону. В ней живут кнопка «Обновить» и метки о
 * несохранённых правках.
 */
</script>

<template lang="pug">
.bar.theme-scope
  .l
    slot(name="left")
  .center
    slot(name="center")
  .r
    slot(name="right")
    slot
</template>

<style lang="stylus" scoped>
// Нижняя панель — часть навигации кабинета: остаётся тёмной даже под светлой
// рабочей областью, поэтому сохраняет и собственную тёмную схему.
.bar
  color-scheme dark
  position fixed
  bottom 0
  left 6rem
  right 0
  min-height 4rem
  display grid
  grid-template-columns 4fr 4fr 4fr
  background-color var(--background-color-alt)
  // Ниже верхней плашки и диалогов (999), выше панелей колонки (900).
  z-index 910
  font-size 1rem
  color var(--color-text)
  padding 0 2rem

.center
  display flex
  justify-content center
  padding-left 1rem
  align-items center
  font-size var(--type-sm)

.l
  display flex
  justify-content flex-start
  padding-left 1rem
  align-items center
  gap 0.6rem
  font-size var(--type-sm)

.r
  display flex
  justify-content flex-end
  align-items center
  gap 0.6rem
</style>
