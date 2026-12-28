<script setup lang="ts">
// Тарифы (ТЗ 3.3): правила «цена часа» для залов, дней недели и времени суток.
definePageMeta({ layout: 'dashboard' })

const { get, post } = useApi()
const { success } = useToaster()
const { pageTitle } = useDashboard()
const { business } = useBusiness()

onMounted(() => { pageTitle.value = 'Тарифы' })

const halls = ref<Array<{ id: string, name: string }>>([])
const tariffs = ref<any[]>([])
const loading = ref(false)

const load = async () => {
  loading.value = true
  try {
    const [list, hallList] = await Promise.all([
      get<any>('tariffs/list'),
      get<{ halls: any[] }>('halls/list'),
    ])
    tariffs.value = list?.tariffs || []
    halls.value = (hallList?.halls || []).map(h => ({ id: h.id, name: h.name }))
  } finally {
    loading.value = false
  }
}

await load()

const hallName = (id: string) => id ? (halls.value.find(h => h.id === id)?.name || 'Зал') : 'Все залы'

const daysText = (days: number[]) => {
  if (!days.length) return 'Все дни'
  return [...days].sort((a, b) => a - b).map(d => IPN_WEEKDAYS[d]).join(', ')
}

const dialogOpen = ref(false)
const editing = ref<any | null>(null)
const confirmOpen = ref(false)
const removing = ref<any | null>(null)
const busy = ref(false)

const openNew = () => { editing.value = null; dialogOpen.value = true }
const openEdit = (tariff: any) => { editing.value = tariff; dialogOpen.value = true }
const askRemove = (tariff: any) => { removing.value = tariff; confirmOpen.value = true }

const remove = async () => {
  if (busy.value || !removing.value) return
  busy.value = true
  try {
    await post('tariffs/delete', { id: removing.value._id })
    success('Тариф удалён')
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
      h1.title Тарифы
      p.sub Цена часа по залам, дням недели и времени
    .actions
      EButton(type="primary" @click="openNew")
        Icon(name="mdi:plus")
        span Новое правило

  Card.alpha.tariff(v-for="t in tariffs" :key="t._id" type="alpha")
    .tariff-head
      span.name {{ t.name }}
      DashboardStatusTag(:text="hallName(t.hallId)" tone="muted")
      DashboardStatusTag(v-if="t.priority" :text="'Приоритет ' + t.priority" tone="accent")
    dl.facts
      .fact
        dt Время
        dd {{ t.timeFrom }}–{{ t.timeTo }}
      .fact
        dt Цена часа
        dd {{ formatMoney(t.pricePerHour) }}
      .fact
        dt Дни
        dd {{ daysText(t.daysOfWeek) }}
      .fact
        dt Мин. длительность
        dd {{ t.minDurationMinutes ? durationLabel(t.minDurationMinutes) : '—' }}
    .tariff-actions
      EButton(size="sm" type="hollow" @click="openEdit(t)") Изменить
      EButton(size="sm" type="danger" @click="askRemove(t)") Удалить

  DashboardEmpty.grid(
    v-if="!tariffs.length"
    icon="mdi:cash-multiple"
    title="Тарифов пока нет"
    text="Добавьте правило — и цена брони посчитается автоматически."
  )
    EButton(type="primary" @click="openNew") Новое правило

  DashboardTariffDialog(v-model="dialogOpen" :tariff="editing" :halls="halls" @saved="load")

  DashboardFormDialog(
    v-model="confirmOpen"
    title="Удалить тариф?"
    confirm-label="Удалить"
    danger
    :busy="busy"
    @confirm="remove"
  )
    p.dim(v-if="removing") Правило «{{ removing.name }}» будет удалено.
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

.tariff
  display flex
  flex-direction column
  gap 0.5rem

.tariff-head
  display flex
  flex-wrap wrap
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

.tariff-actions
  display flex
  // Кнопки разнесены по краям карточки: «Изменить» слева, «Удалить» справа.
  // Так по ним проще попасть и они не читаются как одна группа.
  justify-content space-between
  gap 0.5rem
  margin-top auto
  padding-top 0.5rem

.dim
  margin 0
  color var(--color-text-muted)
</style>
