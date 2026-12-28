<script lang="ts" setup>
/**
 * Панель у правого края иконочной колонки кабинета.
 *
 * Обе роли живут в одном компоненте, чтобы переход по наведению не «прыгал»:
 *
 * - `sub`  — разделы, убранные за «точки»: иконка + название, строка 4rem,
 *            по клику открывается раздел;
 * - `hint` — названия основных разделов, выровненные по их иконкам. Читается
 *            как подпись к колонке, но каждая строка тоже кликабельна, поэтому
 *            зона наведения — «иконка + название», а не только квадрат 6rem.
 *
 * Строки по 4rem; панель начинается под верхней плашкой (4rem) и тянется до
 * нижнего края окна, поэтому ни одну плашку не перекрывает.
 *
 * Панель принимает указатель: отдых на фоне держит её открытой, а строка — это
 * крупная цель клика. Строки-подсказки вне порядка табуляции: клавиатурный путь
 * даёт сама колонка.
 */
// Форма строки; колонка собирает их из своей конфигурации разделов.
type SidePanelItem = {
  id: string
  label: string
  icon?: string
  active?: boolean
}

const props = withDefaults(defineProps<{
  items: SidePanelItem[]
  mode?: 'sub' | 'hint'
  /** id строки под указателем либо иконки, открывшей панель. */
  hovered?: string | null
}>(), {
  mode: 'sub',
  hovered: null,
})

const emit = defineEmits<{
  select: [id: string]
  /** Указатель перешёл на строку — родитель может перенести подсветку. */
  hover: [id: string]
}>()

const isHint = computed(() => props.mode === 'hint')

const select = (item: SidePanelItem) => emit('select', item.id)
const hover = (item: SidePanelItem) => emit('hover', item.id)
</script>

<template lang="pug">
.dashboard-sub-sidebar(
  :class="`mode-${mode}`"
  role="menu"
)
  button.sub-row(
    v-for="item in items"
    :key="item.id"
    type="button"
    role="menuitem"
    :tabindex="isHint ? -1 : 0"
    :class="{ active: item.active, hovered: hovered === item.id }"
    @mouseenter="hover(item)"
    @click="select(item)"
  )
    Icon.sub-icon(v-if="item.icon" :name="item.icon")
    span.sub-label {{ item.label }}
</template>

<style lang="stylus" scoped>
.dashboard-sub-sidebar
  position fixed
  top 4rem
  left 6rem
  // От верхней плашки до самого низа окна. На страницах с нижней плашкой она
  // нарисована выше (z-index 910), поэтому видимая колонка останавливается на
  // ней; без плашки колонка доходит до низа страницы.
  bottom 0
  z-index 950
  display flex
  flex-direction column
  // Ширина по самой длинной подписи; потолок не даёт длинному названию закрыть
  // половину страницы.
  width max-content
  min-width 9.5rem
  max-width 20rem
  overflow-y auto
  // Панель подразделов выводится из того же тона, что и колонка меню, но на
  // ступень светлее (`--background-color-alt-hl`). Запасное значение здесь
  // раньше было синеватым и выбивалось из палитры кабинета — теперь панель
  // берёт цвет только у темы.
  background-color var(--background-color-alt-hl)
  color var(--color-text)
  border-radius 0 0.35rem 0.35rem 0
  box-shadow 0.4rem 0.5rem 1.1rem var(--color-shadow)

.sub-row
  display flex
  align-items center
  gap 0.8rem
  flex 0 0 4rem
  width 100%
  height 4rem
  margin 0
  padding 0 1.6rem 0 1rem
  border 0
  background transparent
  color inherit
  font inherit
  font-size var(--type-sm)
  line-height 1.2
  text-align left
  cursor pointer

  &:hover
  &.hovered
    background-color var(--color-main-haze)
    color var(--color-text)

  &:focus-visible
    outline 2px solid var(--color-accent)
    outline-offset -2px

  &.active
    color var(--color-text)
    box-shadow inset 3px 0 0 var(--color-accent)

.sub-icon
  flex 0 0 auto
  font-size 1.4rem

.sub-label
  overflow hidden
  white-space nowrap
  text-overflow ellipsis
</style>
