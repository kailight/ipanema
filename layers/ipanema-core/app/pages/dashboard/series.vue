<script setup lang="ts">
// Серии броней (ТЗ 3.6.2): регулярные занятия по дням недели на период.
definePageMeta({ layout: 'dashboard' })

const { get, post } = useApi()
const { success } = useToaster()
const { pageTitle } = useDashboard()

onMounted(() => { pageTitle.value = 'Серии броней' })

const halls = ref<Array<{ id: string, name: string }>>([])
const series = ref<any[]>([])
const loading = ref(false)

const load = async () => {
  loading.value = true
  try {
    const [list, hallList] = await Promise.all([
      get<any>('series/list'),
      get<{ halls: any[] }>('halls/list'),
    ])
    series.value = list?.series || []
    halls.value = (hallList?.halls || []).map(h => ({ id: h.id, name: h.name }))
  } finally {
    loading.value = false
  }
}

await load()

const hallName = (id: string) => halls.value.find(h => h.id === id)?.name || 'Зал'
const daysText = (days: number[]) => [...days].sort((a, b) => a - b).map(d => IPN_WEEKDAYS[d]).join(', ')

const dialogOpen = ref(false)
const confirmOpen = ref(false)
const removing = ref<any | null>(null)
const busy = ref(false)

const askCancel = (item: any) => { removing.value = item; confirmOpen.value = true }

const cancel = async () => {
  if (busy.value || !removing.value) return
  busy.value = true
  try {
    const data = await post<{ cancelled: number }>('series/cancel', { id: removing.value._id })
    success(`Серия отменена, снято броней: ${data?.cancelled ?? 0}`)
    confirmOpen.value = false
    removing.value = null
    await load()
  } finally {
    busy.value = false
  }
}
</script>

<template lang="pug">
DashboardPage.grid
  .head
    div
      h1.title Серии броней
      p.sub Регулярные занятия по дням недели
    .actions
      EButton(type="primary" @click="dialogOpen = true")
        Icon(name="mdi:repeat")
        span Новая серия

  Card.alpha.series(v-for="s in series" :key="s._id" type="alpha")
    .series-head
      span.name {{ s.name }}
      DashboardStatusTag(:text="s.status === 'cancelled' ? 'Отменена' : 'Активна'" :tone="s.status === 'cancelled' ? 'muted' : 'success'")
    dl.facts
      .fact
        dt Зал
        dd {{ hallName(s.hallId) }}
      .fact
        dt Дни
        dd {{ daysText(s.weekdays) }}
      .fact
        dt Время
        dd {{ s.timeFrom }} · {{ durationLabel(s.durationMinutes) }}
      .fact
        dt Период
        dd {{ formatDate(s.dateFrom) }} — {{ s.dateUntil ? formatDate(s.dateUntil) : '…' }}
      .fact
        dt Создано
        dd {{ s.generatedCount }}
      .fact
        dt Конфликты
        dd {{ (s.conflicts || []).length }}
    .series-actions
      EButton(v-if="s.status !== 'cancelled'" size="sm" type="danger" @click="askCancel(s)") Отменить серию

  DashboardEmpty.grid(
    v-if="!series.length"
    icon="mdi:repeat"
    title="Серий нет"
    text="Серия создаст брони по дням недели на нужный период одним действием."
  )
    EButton(type="primary" @click="dialogOpen = true") Новая серия

  DashboardSeriesDialog(v-model="dialogOpen" :halls="halls" @saved="load")

  DashboardFormDialog(
    v-model="confirmOpen"
    title="Отменить серию?"
    confirm-label="Отменить серию"
    danger
    :busy="busy"
    @confirm="cancel"
  )
    p.dim(v-if="removing") Будущие брони серии «{{ removing.name }}» будут отменены. Прошедшие не трогаем.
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

.actions
  display flex
  gap 0.5rem

.series
  display flex
  flex-direction column
  gap 0.5rem

.series-head
  display flex
  align-items center
  gap 0.5rem

.name
  font-weight 600

.facts
  display grid
  grid-template-columns 1fr 1fr
  gap 0.35rem 1rem
  margin 0.25rem 0 0

.fact
  display flex
  flex-direction column

dt
  font-size 0.72rem
  color var(--color-text-muted)

dd
  margin 0
  font-size var(--type-sm)
  font-weight 500

.series-actions
  display flex
  // У серии одно действие — отмена; держим его у правого края карточки, как
  // «Удалить» на остальных карточках.
  justify-content flex-end
  gap 0.5rem
  margin-top auto
  padding-top 0.5rem

.dim
  margin 0
  color var(--color-text-muted)
</style>
