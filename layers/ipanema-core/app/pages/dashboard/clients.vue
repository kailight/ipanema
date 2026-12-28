<script setup lang="ts">
// Клиенты (ТЗ 3.6): база бизнеса с числом визитов, выручкой и заметками.
definePageMeta({ layout: 'dashboard' })

const { get } = useApi()
const { pageTitle } = useDashboard()
const { business } = useBusiness()

onMounted(() => { pageTitle.value = 'Клиенты' })

const tz = computed(() => business.value?.timezone || 'Europe/Moscow')

const query = ref('')
const clients = ref<any[]>([])
const loading = ref(false)

const load = async () => {
  loading.value = true
  try {
    const params: Record<string, any> = { limit: 200 }
    if (query.value) params.q = query.value
    const data = await get<any>('clients/list', params)
    clients.value = data?.clients || []
  } finally {
    loading.value = false
  }
}

await load()
watch(query, () => { load() })

const dialogOpen = ref(false)
const editing = ref<any | null>(null)

const openNew = () => { editing.value = null; dialogOpen.value = true }
const openEdit = (client: any) => { editing.value = client; dialogOpen.value = true }
const saved = async () => { await load() }
</script>

<template lang="pug">
DashboardPage.grid
  .head
    div
      h1.title Клиенты
      p.sub Контакты, визиты и сумма покупок
    .actions
      EButton(type="primary" @click="openNew")
        Icon(name="mdi:account-plus")
        span Новый клиент

  Card(type="alpha").filters
    EInput(v-model="query" label="Поиск" placeholder="Имя или телефон")

  Card(type="alpha").list
    .list-head
      h2.list-title Список
      span.list-count {{ clients.length }}
    DashboardEmpty(
      v-if="!clients.length && !loading"
      icon="mdi:account-search-outline"
      title="Клиентов нет"
      text="Клиент появится автоматически при первой брони."
    )
    .table(v-else)
      .thead
        span.th Имя
        span.th Телефон
        span.th Визиты
        span.th Последний визит
        span.th Сумма
        span.th
      .tr(v-for="c in clients" :key="c._id")
        span.td.td-name {{ c.name || 'Без имени' }}
        span.td {{ c.phone }}
        span.td {{ c.bookingsCount ?? c.visitsCount ?? 0 }}
        span.td {{ c.lastVisitAt ? formatDate(c.lastVisitAt, tz) : '—' }}
        span.td.td-sum {{ formatMoney(c.revenue) }}
        span.td.td-actions
          EButton(size="sm" type="hollow" @click="openEdit(c)") Открыть

  DashboardClientDialog(v-model="dialogOpen" :client="editing" @saved="saved")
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

.filters
  grid-column 1/-1
  display grid
  grid-template-columns repeat(auto-fit, minmax(12rem, 1fr))
  gap 0.75rem
  align-items end

.list
  grid-column 1/-1

.list-head
  display flex
  align-items baseline
  justify-content space-between
  margin-bottom 0.75rem

.list-title
  margin 0
  font-size var(--type-lg)

.list-count
  font-size var(--type-sm)
  color var(--color-text-muted)

// Таблица — один грид, строки делят его колонки через `subgrid`: иначе `auto` в
// последней колонке подгоняла бы ширины под содержимое каждой строки отдельно и
// колонки «плавали» по вертикали.
.table
  display grid
  grid-template-columns minmax(0, 1.4fr) minmax(0, 1.2fr) 5rem minmax(0, 1fr) minmax(0, 0.9fr) auto
  column-gap 0.75rem

.thead
.tr
  display grid
  grid-template-columns subgrid
  grid-column 1/-1
  align-items center

.thead
  padding-bottom 0.35rem
  border-bottom 1px solid var(--color-main-border)

.th
  font-size 0.75rem
  font-weight 600
  color var(--color-text-muted)

.tr
  padding 0.55rem 0
  border-top 1px solid var(--color-main-border)

.td
  font-size var(--type-sm)

.td-name
  font-weight 600

.td-sum
  font-weight 600
  white-space nowrap

.td-actions
  display flex
  justify-content flex-end

@media (max-width: 800px)
  .thead
    display none
  .table
    grid-template-columns 1fr auto
</style>
