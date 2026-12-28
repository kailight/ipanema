<script setup lang="ts">
// Аналитика (ТЗ 3.6.4): выручка, загрузка и разрезы за период.
import dayjs from 'dayjs'

definePageMeta({ layout: 'dashboard' })

const { get } = useApi()
const { pageTitle } = useDashboard()
const { business } = useBusiness()

onMounted(() => { pageTitle.value = 'Аналитика' })

const tz = computed(() => business.value?.timezone || 'Europe/Moscow')

const from = ref(dayjs().tz(tz.value).startOf('month').format('YYYY-MM-DD'))
const to = ref(dayjs().tz(tz.value).format('YYYY-MM-DD'))

const summary = ref<any | null>(null)
const loading = ref(false)

const load = async () => {
  loading.value = true
  try {
    summary.value = await get<any>('analytics/summary', { from: from.value, to: to.value })
  } finally {
    loading.value = false
  }
}

await load()
watch([from, to], () => { load() })

const cards = computed(() => {
  const s = summary.value || {}
  return [
    { icon: 'mdi:cash-multiple', label: 'Выручка', value: formatMoney(s.revenue || 0), tone: 'accent' },
    { icon: 'mdi:cash-check', label: 'Оплачено', value: formatMoney(s.paidRevenue || 0), tone: 'success' },
    { icon: 'mdi:chart-line', label: 'Средний чек', value: formatMoney(s.averageCheck || 0), tone: 'default' },
    { icon: 'mdi:book-open-blank-variant', label: 'Броней', value: s.bookingsCount ?? 0, tone: 'default' },
    { icon: 'mdi:close-circle-outline', label: 'Отмен, %', value: (s.cancelRate ?? 0) + '%', tone: 'warning' },
  ]
})

const maxDayRevenue = computed(() => Math.max(1, ...(summary.value?.byDay || []).map((d: any) => d.revenue || 0)))
const maxHour = computed(() => Math.max(1, ...(summary.value?.byHour || []).map((h: any) => h.bookings || 0)))
</script>

<template lang="pug">
DashboardPage.grid
  .head
    div
      h1.title Аналитика
      p.sub Выручка и загрузка за период
    .range
      EInput(v-model="from" type="date" label="С")
      EInput(v-model="to" type="date" label="По")

  DashboardStatCard(
    v-for="c in cards"
    :key="c.label"
    :icon="c.icon"
    :label="c.label"
    :value="c.value"
    :tone="c.tone"
  )

  Card(type="alpha").panel
    h2.panel-title Загрузка залов
    DashboardEmpty(
      v-if="!(summary?.occupancy || []).length"
      icon="mdi:chart-timeline-variant"
      title="Нет данных"
      text="За выбранный период нет рабочих часов."
    )
    .bar-row(v-for="row in (summary?.occupancy || [])" :key="row.key")
      span.bar-label {{ row.label }}
      .bar-track
        .bar-fill(:style="{ width: row.percent + '%' }")
      span.bar-value {{ row.percent }}%

  Card(type="alpha").panel
    h2.panel-title Выручка по залам
    .table
      .tr(v-for="row in (summary?.byHall || [])" :key="row.hallId")
        span.td.td-name {{ row.name }}
        span.td {{ row.bookings }} бронь
        span.td.td-sum {{ formatMoney(row.revenue) }}

  Card(type="alpha").panel
    h2.panel-title Выручка по дням
    .bars
      .bar-col(v-for="row in (summary?.byDay || [])" :key="row.date")
        .bar-column
          .bar-column-fill(:style="{ height: Math.round((row.revenue / maxDayRevenue) * 100) + '%' }")
        span.bar-date {{ formatDate(row.date, tz).slice(0, 5) }}

  Card(type="alpha").panel
    h2.panel-title Нагрузка по часам
    .bar-row(v-for="row in (summary?.byHour || [])" :key="row.hour")
      span.bar-label {{ String(row.hour).padStart(2, '0') }}:00
      .bar-track
        .bar-fill(:style="{ width: Math.round((row.bookings / maxHour) * 100) + '%' }")
      span.bar-value {{ row.bookings }}

  Card(type="alpha").panel
    h2.panel-title Топ клиентов
    DashboardEmpty(
      v-if="!(summary?.topClients || []).length"
      icon="mdi:account-star-outline"
      title="Пока никого"
      text="Клиенты появятся после первых броней."
    )
    .table
      .tr(v-for="(row, i) in (summary?.topClients || [])" :key="row.clientId || i")
        span.td.td-rank {{ i + 1 }}
        span.td.td-name {{ row.name || 'Без имени' }}
        span.td {{ row.bookings }} бронь
        span.td.td-sum {{ formatMoney(row.revenue) }}

  DashboardBottomBar
    template(#left) Период: {{ formatDate(from, tz) }} — {{ formatDate(to, tz) }}
    template(#center) {{ loading ? 'Загрузка…' : 'Готово' }}
    EButton(size="sm" type="hollow" :disabled="loading" @click="load") Обновить
</template>

<style lang="stylus" scoped>
.head
  grid-column 1/-1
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

.range
  display flex
  gap 0.75rem

.panel
  grid-column 1/-1

.panel-title
  margin 0 0 0.75rem
  font-size var(--type-lg)

.bar-row
  display grid
  grid-template-columns 8rem 1fr 3rem
  align-items center
  gap 0.75rem
  padding 0.2rem 0

.bar-label
  font-size var(--type-sm)
  color var(--color-text-muted)
  overflow hidden
  text-overflow ellipsis
  white-space nowrap

.bar-track
  height 0.7rem
  border-radius 999px
  background-color var(--color-surface-muted)
  overflow hidden

.bar-fill
  height 100%
  border-radius 999px
  background-color var(--color-accent)

.bar-value
  font-size var(--type-sm)
  font-weight 600
  text-align right

.table
  display flex
  flex-direction column

.tr
  display grid
  grid-template-columns minmax(0, 1.6fr) minmax(0, 1fr) auto
  align-items center
  gap 0.75rem
  padding 0.45rem 0
  border-top 1px solid var(--color-main-border)

.td
  font-size var(--type-sm)

.td-name
  font-weight 600

.td-rank
  color var(--color-text-muted)

.td-sum
  font-weight 600
  white-space nowrap

.bars
  display flex
  align-items flex-end
  gap 0.35rem
  height 10rem

.bar-col
  display flex
  flex-direction column
  align-items center
  gap 0.3rem
  flex 1
  height 100%
  justify-content flex-end

.bar-column
  width 100%
  flex 1
  display flex
  align-items flex-end
  background-color var(--color-surface-muted)
  border-radius 0.3rem
  overflow hidden

.bar-column-fill
  width 100%
  background-color var(--color-accent)

.bar-date
  font-size 0.65rem
  color var(--color-text-muted)
  white-space nowrap
</style>
