<script setup lang="ts">
// Промокоды (ТЗ 3.6.1): скидка процентом или суммой, срок и лимит применений.
definePageMeta({ layout: 'dashboard' })

const { get, post } = useApi()
const { success } = useToaster()
const { pageTitle } = useDashboard()

onMounted(() => { pageTitle.value = 'Промокоды' })

const promos = ref<any[]>([])
const loading = ref(false)

const load = async () => {
  loading.value = true
  try {
    const data = await get<any>('promos/list')
    promos.value = data?.promos || []
  } finally {
    loading.value = false
  }
}

await load()

const scopeText = (promo: any) => (promo.hallIds?.length ? `${promo.hallIds.length} зал(а)` : 'Все залы')
const valueText = (promo: any) => (promo.kind === 'percent' ? `${promo.value}%` : formatMoney(promo.value))
const periodText = (promo: any) => {
  if (!promo.validFrom && !promo.validUntil) return 'Без срока'
  return `${promo.validFrom ? formatDate(promo.validFrom) : '…'} — ${promo.validUntil ? formatDate(promo.validUntil) : '…'}`
}

const dialogOpen = ref(false)
const editing = ref<any | null>(null)
const confirmOpen = ref(false)
const removing = ref<any | null>(null)
const busy = ref(false)

const openNew = () => { editing.value = null; dialogOpen.value = true }
const openEdit = (promo: any) => { editing.value = promo; dialogOpen.value = true }
const askRemove = (promo: any) => { removing.value = promo; confirmOpen.value = true }

const remove = async () => {
  if (busy.value || !removing.value) return
  busy.value = true
  try {
    await post('promos/delete', { id: removing.value._id })
    success('Промокод удалён')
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
      h1.title Промокоды
      p.sub Скидки для клиентов на публичной странице
    .actions
      EButton(type="primary" @click="openNew")
        Icon(name="mdi:plus")
        span Новый промокод

  Card.alpha.promo(v-for="p in promos" :key="p._id" type="alpha")
    .promo-head
      span.code {{ p.code }}
      DashboardStatusTag(:text="valueText(p)" tone="accent")
      DashboardStatusTag(:text="p.status === 'active' ? 'Активен' : 'Выключен'" :tone="p.status === 'active' ? 'success' : 'muted'")
    dl.facts
      .fact
        dt Область
        dd {{ scopeText(p) }}
      .fact
        dt Срок
        dd {{ periodText(p) }}
      .fact
        dt Лимит
        dd {{ p.maxUses ? p.usedCount + ' / ' + p.maxUses : 'Без лимита' }}
      .fact
        dt Мин. длительность
        dd {{ p.minDurationMinutes ? durationLabel(p.minDurationMinutes) : '—' }}
    .promo-actions
      EButton(size="sm" type="hollow" @click="openEdit(p)") Изменить
      EButton(size="sm" type="danger" @click="askRemove(p)") Удалить

  DashboardEmpty.grid(
    v-if="!promos.length"
    icon="mdi:tag-outline"
    title="Промокодов нет"
    text="Создайте промокод — клиент введёт его на странице брони."
  )
    EButton(type="primary" @click="openNew") Новый промокод

  DashboardPromoDialog(v-model="dialogOpen" :promo="editing" @saved="load")

  DashboardFormDialog(
    v-model="confirmOpen"
    title="Удалить промокод?"
    confirm-label="Удалить"
    danger
    :busy="busy"
    @confirm="remove"
  )
    p.dim(v-if="removing") Промокод «{{ removing.code }}» будет удалён.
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

.promo
  display flex
  flex-direction column
  gap 0.5rem

.promo-head
  display flex
  flex-wrap wrap
  align-items center
  gap 0.5rem

.code
  font-weight 700
  font-family monospace
  letter-spacing 0.03em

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

.promo-actions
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
