<script setup lang="ts">
// Календарь загрузки (ТЗ 3.4): недельная сетка «залы × дни». Занятое время
// рисуется цветом зала, клик открывает карточку брони.
import dayjs from 'dayjs'

definePageMeta({ layout: 'dashboard' })

const { get } = useApi()
const { pageTitle } = useDashboard()
const { business } = useBusiness()

onMounted(() => { pageTitle.value = 'Календарь' })

const tz = computed(() => business.value?.timezone || 'Europe/Moscow')

/** Понедельник недели, в которой лежит сегодняшняя дата бизнеса. */
const mondayOf = (date: dayjs.Dayjs) => date.subtract((date.day() + 6) % 7, 'day').startOf('day')

const weekStartKey = ref(mondayOf(dayjs().tz(tz.value)).format('YYYY-MM-DD'))
const hallFilter = ref('')
const includeCancelled = ref(false)

const weekStart = computed(() => dayjs.tz(weekStartKey.value, tz.value))
const days = computed(() => Array.from({ length: 7 }, (_, i) => weekStart.value.add(i, 'day')))
const dateKey = (iso: string | dayjs.Dayjs) => dayjs(iso).tz(tz.value).format('YYYY-MM-DD')

const halls = ref<any[]>([])
const bookings = ref<any[]>([])
const loading = ref(false)

const hallOptions = computed(() => [
  { title: 'Все залы', value: '' },
  ...halls.value.map(h => ({ title: h.name, value: h.id })),
])

const load = async () => {
  loading.value = true
  try {
    const params: Record<string, any> = {
      from: weekStartKey.value,
      to: days.value[6].format('YYYY-MM-DD'),
    }
    if (hallFilter.value) params.hallId = hallFilter.value
    if (includeCancelled.value) params.includeCancelled = 'true'

    const data = await get<any>('bookings/calendar', params)
    halls.value = data?.halls || []
    bookings.value = data?.bookings || []
  } finally {
    loading.value = false
  }
}

await load()
watch([weekStartKey, hallFilter, includeCancelled], () => { load() })

// Часовой пояс бизнеса догружается асинхронно. Если он отличается от значения по
// умолчанию, пересчитываем начало недели в зоне бизнеса — иначе у тенантов не из
// Москвы неделя на границе суток начиналась бы не с того дня.
watch(tz, (value) => {
  const monday = mondayOf(dayjs().tz(value)).format('YYYY-MM-DD')
  if (monday !== weekStartKey.value) weekStartKey.value = monday
})

const shiftWeek = (delta: number) => {
  weekStartKey.value = weekStart.value.add(delta, 'week').format('YYYY-MM-DD')
}
const goToday = () => { weekStartKey.value = mondayOf(dayjs().tz(tz.value)).format('YYYY-MM-DD') }

const hallColor = (id: string) => halls.value.find(h => h.id === id)?.color || 'var(--color-accent)'

/** Брони конкретного зала на конкретный день, отсортированные по времени. */
const itemsFor = (hallId: string, key: string) => bookings.value
  .filter(b => b.hallId === hallId && dateKey(b.startsAt) === key)
  .sort((a, b) => String(a.startsAt).localeCompare(String(b.startsAt)))

const isToday = (day: dayjs.Dayjs) => day.format('YYYY-MM-DD') === dayjs().tz(tz.value).format('YYYY-MM-DD')

const detailsOpen = ref(false)
const active = ref<any | null>(null)
const openBooking = (booking: any) => { active.value = booking; detailsOpen.value = true }
const reload = async () => { await load() }
</script>

<template lang="pug">
DashboardPage
  .head
    div
      h1.title Календарь
      p.sub {{ weekStart.format('DD.MM') }} — {{ days[6].format('DD.MM.YYYY') }}
    .nav
      EButton(type="hollow" size="sm" @click="shiftWeek(-1)")
        Icon(name="mdi:chevron-left")
        span Назад
      EButton(type="hollow" size="sm" @click="goToday") Сегодня
      EButton(type="hollow" size="sm" @click="shiftWeek(1)")
        span Вперёд
        Icon(name="mdi:chevron-right")

  Card(type="alpha").controls
    ESelect(v-model="hallFilter" label="Зал" :options="hallOptions")
    label.toggle
      Switch(v-model="includeCancelled")
      span Показывать отменённые

  Card(type="alpha").board
    .board-head
      .cell.corner Зал
      .cell.day(
        v-for="day in days"
        :key="day.format('YYYY-MM-DD')"
        :class="{ today: isToday(day) }"
      )
        span.day-name {{ IPN_WEEKDAYS[day.day()] }}
        span.day-date {{ day.format('DD.MM') }}

    .board-row(v-for="hall in halls" :key="hall.id")
      .cell.hall
        span.dot(:style="{ backgroundColor: hallColor(hall.id) }")
        span {{ hall.name }}
      .cell.day(
        v-for="day in days"
        :key="dateKey(day)"
        :class="{ today: isToday(day), weekend: [0, 6].includes(day.day()) }"
      )
        .slot(
          v-for="b in itemsFor(hall.id, dateKey(day))"
          :key="b._id"
          :class="`status-${b.status}`"
          :style="{ borderColor: hallColor(hall.id) }"
          @click="openBooking(b)"
        )
          span.slot-time {{ formatTime(b.startsAt, tz) }}–{{ formatTime(b.endsAt, tz) }}
          span.slot-name {{ b.clientName || 'Без имени' }}

    DashboardEmpty(
      v-if="!halls.length"
      icon="mdi:door-closed"
      title="Залов пока нет"
      text="Добавьте залы в разделе «Залы», чтобы увидеть расписание."
    )

  DashboardBottomBar
    template(#left) Занято записей: {{ bookings.length }}
    template(#center) {{ loading ? 'Загрузка…' : weekStart.format('DD.MM.YYYY') }}
    EButton(size="sm" type="hollow" :disabled="loading" @click="reload") Обновить

  DashboardBookingDetails(v-model="detailsOpen" :booking="active" :halls="halls" @changed="reload")
</template>

<style lang="stylus" scoped>
.head
  display flex
  flex-wrap wrap
  align-items flex-end
  justify-content space-between
  gap 1rem

.title
  margin 0
  font-size var(--type-2xl)
  font-weight 700

.sub
  margin 0.25rem 0 0
  font-size var(--type-sm)
  color var(--color-text-muted)

.nav
  display flex
  gap 0.5rem

.controls
  display flex
  flex-wrap wrap
  align-items flex-end
  gap 1rem
  margin-top 1rem

.toggle
  display inline-flex
  align-items center
  gap 0.5rem
  font-size var(--type-sm)
  color var(--color-text-muted)

.board
  margin-top 1rem
  padding 0
  overflow-x auto

.board-head
.board-row
  display grid
  grid-template-columns 12rem repeat(7, minmax(9rem, 1fr))
  min-width 72rem

.board-head
  border-bottom 1px solid var(--color-main-border)

.cell
  padding 0.5rem 0.6rem
  border-right 1px solid var(--color-main-border)
  min-height 2.6rem

.corner
  font-weight 600
  color var(--color-text-muted)

.day
  &.today
    background-color unquote('color-mix(in oklab, var(--color-accent) 8%, transparent)')
  &.weekend
    background-color var(--color-surface-muted)

.board-head .day
  display flex
  flex-direction column
  align-items center

.day-name
  font-weight 600
  font-size var(--type-sm)

.day-date
  font-size 0.75rem
  color var(--color-text-muted)

.hall
  display flex
  align-items center
  gap 0.45rem
  font-weight 600

.dot
  width 0.7rem
  height 0.7rem
  border-radius 50%

.slot
  display block
  padding 0.35rem 0.5rem
  margin-bottom 0.35rem
  border-left 3px solid var(--color-accent)
  border-radius 0.35rem
  background-color var(--color-surface-muted)
  font-size 0.75rem
  cursor pointer
  &:hover
    background-color var(--color-main-soft)
  &.status-cancelled
    opacity 0.5
    text-decoration line-through
  &.status-new
    font-weight 600

.slot-time
  display block

.slot-name
  display block
  color var(--color-text-muted)
</style>
