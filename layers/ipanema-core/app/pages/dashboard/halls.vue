<script setup lang="ts">
// Залы (ТЗ 3.2): карточки с площадкой, вместимостью и рабочими часами.
// Зал без будущих броней удаляется физически, с бронями — уходит в архив.
definePageMeta({ layout: 'dashboard' })

const { get, post } = useApi()
const { success, error } = useToaster()
const { pageTitle } = useDashboard()
const { business } = useBusiness()

onMounted(() => { pageTitle.value = 'Залы' })

const tz = computed(() => business.value?.timezone || 'Europe/Moscow')

const { data, refresh } = await useAsyncData('ipn-halls', async () => {
  const [halls, locations] = await Promise.all([
    get<{ halls: any[] }>('halls/list'),
    get<{ locations: any[] }>('locations/list'),
  ])
  return { halls: halls?.halls || [], locations: locations?.locations || [] }
}, { default: () => ({ halls: [], locations: [] }) })

const halls = computed(() => (data.value?.halls || []).map(h => ({ ...h, _id: h.id })))
const locations = computed(() => data.value?.locations || [])

const dialogOpen = ref(false)
const editing = ref<any | null>(null)
const confirmOpen = ref(false)
const removing = ref<any | null>(null)
const busy = ref(false)

const openNew = () => { editing.value = null; dialogOpen.value = true }
const openEdit = (hall: any) => { editing.value = hall; dialogOpen.value = true }

const askRemove = (hall: any) => { removing.value = hall; confirmOpen.value = true }

const remove = async () => {
  if (busy.value || !removing.value) return
  busy.value = true
  try {
    await post('halls/delete', { id: removing.value._id })
    success('Зал удалён')
    confirmOpen.value = false
    removing.value = null
    await refresh()
  } finally {
    busy.value = false
  }
}

const saved = async () => {
  await refresh()
  if (editing.value) success('Зал сохранён')
  editing.value = null
}

const hoursText = (hall: any) => {
  const hours = hall.workingHours || []
  if (!hours.length) return 'Рабочие часы не заданы'
  const first = hours[0]
  const same = hours.every((h: any) => h.from === first.from && h.to === first.to)
  return same
    ? `Ежедневно ${first.from}–${first.to}`
    : `${hours.length} дн. · ${first.from}–${first.to}`
}

const locationName = (id: string) => locations.value.find(l => l._id === id)?.name || '—'
</script>

<template lang="pug">
DashboardPage.grid
  .head
    div
      h1.title Залы
      p.sub Площадки, рабочие часы и шаг сетки бронирования
    .actions
      EButton(type="primary" @click="openNew")
        Icon(name="mdi:plus")
        span Новый зал

  Card.alpha.hall(v-for="hall in halls" :key="hall._id" type="alpha")
    .hall-head
      .hall-title
        span.dot(:style="{ backgroundColor: hall.color || 'var(--color-accent)' }")
        span.name {{ hall.name }}
      DashboardStatusTag(:text="hall.status === 'archived' ? 'Архив' : 'Активен'" :tone="hall.status === 'archived' ? 'muted' : 'success'")
    dl.facts
      .fact
        dt Площадка
        dd {{ locationName(hall.locationId) }}
      .fact
        dt Вместимость
        dd {{ hall.capacity ? '~' + hall.capacity + ' чел.' : '—' }}
      .fact
        dt Площадь
        dd {{ hall.areaM2 ? hall.areaM2 + ' м²' : '—' }}
      .fact
        dt Шаг сетки
        dd {{ hall.slotStepMinutes ? hall.slotStepMinutes + ' мин' : 'по умолчанию' }}
      .fact
        dt Онлайн
        dd {{ hall.onlineBooking ? 'Да' : 'Нет' }}
    p.hours {{ hoursText(hall) }}
    .hall-actions
      EButton(size="sm" type="hollow" @click="openEdit(hall)") Изменить
      EButton(size="sm" type="danger" @click="askRemove(hall)") Удалить

  DashboardEmpty.grid(
    v-if="!halls.length"
    icon="mdi:door-closed"
    title="Залов пока нет"
    text="Создайте зал, задайте рабочие часы — и он появится на публичной странице брони."
  )
    EButton(type="primary" @click="openNew") Новый зал

  DashboardHallDialog(v-model="dialogOpen" :hall="editing" :locations="locations" @saved="saved")

  DashboardFormDialog(
    v-model="confirmOpen"
    title="Удалить зал?"
    confirm-label="Удалить"
    danger
    :busy="busy"
    @confirm="remove"
  )
    p.dim(v-if="removing") Зал «{{ removing.name }}» будет удалён. Если у него есть будущие брони, он уйдёт в архив.
</template>

<style lang="stylus" scoped>
.head
  grid-column 1/-1
  display flex
  flex-wrap wrap
  align-items flex-end
  justify-content space-between
  gap 1rem
  margin-bottom 0.25rem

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

.hall
  display flex
  flex-direction column
  gap 0.5rem

.hall-head
  display flex
  align-items center
  justify-content space-between
  gap 0.5rem

.hall-title
  display flex
  align-items center
  gap 0.5rem

.dot
  width 0.8rem
  height 0.8rem
  border-radius 50%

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

.hours
  margin 0
  font-size 0.8rem
  color var(--color-text-muted)

.hall-actions
  display flex
  // Кнопки разнесены по краям карточки: «Изменить» слева, «Удалить» справа.
  justify-content space-between
  gap 0.5rem
  margin-top auto
  padding-top 0.5rem

.dim
  margin 0
  color var(--color-text-muted)
</style>
