<script lang="ts" setup>
/**
 * Иконочная колонка кабинета (UX взят у tainoadmin). Ежедневные разделы стоят
 * иконками, остальные спрятаны за «точками»; при наведении на иконку справа
 * раскрывается панель с названиями (подсказка), при наведении на точки — панель
 * со скрытыми разделами:
 *
 * - обычная иконка показывает DashboardSubSideBar в режиме `hint` — названия
 *   всех разделов колонки, выровненные по иконкам, чтобы наведённая иконка
 *   читалась; строка тоже кликабельна;
 * - «точки» показывают ту же панель в режиме `sub` — разделы за точками.
 *
 * Колонка начинается под верхней плашкой (4rem) и заканчивается над нижней
 * (4rem), панели ограничены тем же отрезком, поэтому ни одну плашку не
 * перекрывают. Панели фиксированы и накладываются на страницу — раскладка не
 * дёргается, когда указатель пересекает иконку.
 */

type NavItem = {
  id: string
  label: string
  icon?: string
  /** Текстовая метка вместо иконки для пункта без подходящей иконки. */
  badge?: string
  /** Часть пути после /dashboard/; пустая строка — обзор кабинета. */
  route: string
  /** Рисуется внутри панели «Ещё», а не на колонке. */
  behindMore?: boolean
}

const router = useRouter()
const route = useRoute()
const { signOut } = useAuth()

const items: NavItem[] = [
  { id: 'home', label: 'Обзор', icon: 'mdi:view-dashboard-outline', route: '' },
  { id: 'calendar', label: 'Календарь', icon: 'mdi:calendar-month-outline', route: 'calendar' },
  { id: 'bookings', label: 'Брони', icon: 'mdi:book-open-blank-variant', route: 'bookings' },
  { id: 'halls', label: 'Залы', icon: 'mdi:door-open', route: 'halls' },
  { id: 'tariffs', label: 'Тарифы', icon: 'mdi:cash-multiple', route: 'tariffs' },
  { id: 'pages', label: 'Страницы', icon: 'mdi:file-document-edit-outline', route: 'pages' },
  { id: 'settings', label: 'Настройки', icon: 'mdi:cog-outline', route: 'settings' },
  { id: 'more', label: 'Ещё', icon: 'mdi:dots-horizontal', route: '' },

  // За «точками»; панель выводит их в этом порядке.
  { id: 'clients', label: 'Клиенты', icon: 'mdi:account-group-outline', route: 'clients', behindMore: true },
  { id: 'promos', label: 'Промокоды', icon: 'mdi:tag-outline', route: 'promos', behindMore: true },
  { id: 'series', label: 'Серии броней', icon: 'mdi:repeat', route: 'series', behindMore: true },
  { id: 'analytics', label: 'Аналитика', icon: 'mdi:chart-line', route: 'analytics', behindMore: true },
  { id: 'integrations', label: 'Интеграции', icon: 'mdi:api', route: 'integrations', behindMore: true },
  // Имитация внешней системы (ТЗ 3.5). Подходящей иконки нет, поэтому пункт
  // помечен текстом «AMO» вместо иконки.
  { id: 'amo-emu', label: 'Имитация amoCRM', badge: 'AMO', route: 'amo-emu', behindMore: true },
]

const mainItems = computed(() => items.filter((item) => !item.behindMore))
const moreItems = computed(() => items.filter((item) => item.behindMore))

const subroute = computed(() => {
  const segments = route.path.split('/').filter(Boolean)
  const index = segments.indexOf('dashboard')
  if (index === -1) return ''
  const segment = segments[index + 1] || ''
  return segment === 'page' ? 'pages' : segment
})

const isActive = (item: NavItem) => {
  // «Точки» считаются активными, когда открыт один из разделов за ними.
  if (item.id === 'more') return moreItems.value.some((entry) => entry.route === subroute.value)
  return item.route === subroute.value
}

// Наведение на колонку целиком: id иконки (или строки панели) под указателем.
// Короткая задержка даёт указателю перейти с иконки в панель.
const hovered = ref<string | null>(null)
// Подсветка строки внутри открытой панели. Живёт отдельно от `hovered`:
// `hovered` выбирает панель, поэтому отдых на строке «Ещё» в подсказке не должен
// менять панель на список скрытых разделов.
const rowHover = ref<string | null>(null)
let leaveTimer: ReturnType<typeof setTimeout> | null = null

const cancelRelease = () => {
  if (!leaveTimer) return
  clearTimeout(leaveTimer)
  leaveTimer = null
}

const holdHover = (id: string) => {
  cancelRelease()
  hovered.value = id
  rowHover.value = id
}

const releaseHover = () => {
  cancelRelease()
  leaveTimer = setTimeout(() => {
    hovered.value = null
    rowHover.value = null
    leaveTimer = null
  }, 120)
}

const closePanel = () => {
  cancelRelease()
  hovered.value = null
  rowHover.value = null
}

/** Клавиатурный фокус держит панель открытой, пока остаётся внутри колонки. */
const releaseIfOutside = (event: FocusEvent) => {
  const next = event.relatedTarget as HTMLElement | null
  if (next?.closest('.nav-shell')) return
  releaseHover()
}

const panel = computed(() => {
  if (!hovered.value) return null
  return hovered.value === 'more' ? 'sub' : 'hint'
})

/** Подсвечиваемая строка: под указателем, иначе открывшая панель иконка. */
const highlight = computed(() => rowHover.value ?? hovered.value)

const hintItems = computed(() => mainItems.value.map((item) => ({ id: item.id, label: item.label })))

const morePanelItems = computed(() => moreItems.value.map((item) => ({
  id: item.id,
  label: item.label,
  icon: item.icon,
  badge: item.badge,
  active: item.route === subroute.value,
})))

const go = (target = '') => {
  router.push('/dashboard' + (target ? '/' + target : ''))
}

/** Строки-подсказки ведут себя как иконки; строка «Ещё» открывает список. */
const selectHint = (id: string) => {
  if (id === 'more') {
    holdHover('more')
    return
  }
  const item = mainItems.value.find((entry) => entry.id === id)
  closePanel()
  if (item && item.route !== subroute.value) go(item.route)
}

const selectMore = (id: string) => {
  const item = moreItems.value.find((entry) => entry.id === id)
  closePanel()
  if (item && item.route !== subroute.value) go(item.route)
}

// Панель, открытая наведением, не должна пережить вызванный ею переход.
watch(() => route.fullPath, closePanel)

onBeforeUnmount(cancelRelease)
</script>

<template lang="pug">
.nav-shell(@keydown.esc="closePanel")
  .controls1-wrapper
    .control(
      v-for="item in mainItems"
      :key="item.id"
      :class="{ active: isActive(item) }"
      :aria-label="item.label"
      role="button"
      tabindex="0"
      @mouseenter="holdHover(item.id)"
      @mouseleave="releaseHover"
      @focus="holdHover(item.id)"
      @blur="releaseIfOutside"
      @click="go(item.route)"
      @keydown.enter.prevent="go(item.route)"
      @keydown.space.prevent="go(item.route)"
    )
      Icon(:name="item.icon")
    .control.signout(
      aria-label="Выйти"
      role="button"
      tabindex="0"
      @click="signOut"
      @keydown.enter.prevent="signOut"
      @keydown.space.prevent="signOut"
    )
      Icon(name="mdi:power")

  DashboardSubSideBar(
    v-if="panel === 'hint'"
    mode="hint"
    :items="hintItems"
    :hovered="highlight"
    @mouseenter="cancelRelease"
    @mouseleave="releaseHover"
    @hover="rowHover = $event"
    @select="selectHint"
  )

  DashboardSubSideBar(
    v-else-if="panel === 'sub'"
    :items="morePanelItems"
    :hovered="highlight"
    @mouseenter="holdHover('more')"
    @mouseleave="releaseHover"
    @hover="rowHover = $event"
    @select="selectMore"
  )
</template>

<style lang="stylus" scoped>
.nav-shell
  position relative
  width 6rem
  height 100%
  flex 0 0 6rem

.controls1-wrapper
  width 6rem
  height 100%
  background-color var(--background-color-alt)
  // Иконки начинаются под верхней плашкой (4rem) и останавливаются над нижней,
  // чтобы панели делили тот же отрезок и не перекрывали плашки.
  padding-top 4rem
  padding-bottom 4rem
  display flex
  flex-direction column
  overflow visible

  .control
    cursor pointer
    color var(--color-text-muted)
    width 100%
    height 4rem
    flex 0 0 4rem
    display flex
    justify-content center
    align-items center
    font-size 2rem
    &:hover
      color var(--color-text)
      background-color var(--background-color-alt-hl)
    &:focus-visible
      outline 2px solid var(--color-accent)
      outline-offset -4px
    &.active
      color var(--color-text)
      background-color var(--background-color-alt-hl)
      box-shadow inset 3px 0 0 var(--color-accent)

.signout
  margin-top auto
</style>
