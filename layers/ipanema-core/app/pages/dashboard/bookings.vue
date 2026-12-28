<script setup lang="ts">
// Брони (ТЗ 3.4): список с фильтрами, ручное создание и подтверждение заявок.
// Строка открывает карточку брони, где меняются статус, оплата и время.
definePageMeta({ layout: 'dashboard' })

const route = useRoute()
const router = useRouter()
const { get, post } = useApi()
const { success } = useToaster()
const { pageTitle } = useDashboard()
const { business } = useBusiness()

onMounted(() => { pageTitle.value = 'Брони' })

const tz = computed(() => business.value?.timezone || 'Europe/Moscow')

const filters = reactive({ from: '', to: '', hallId: '', status: '', q: '' })

// Шаг бесконечной прокрутки: за один запрос приходит сотня броней, остальные —
// по мере догрузки. Сервер отдаёт страницу через `offset`/`limit` и общий `total`.
const PAGE_SIZE = 100

const rows = ref<any[]>([])
const total = ref(0)
const halls = ref<Array<{ id: string, name: string, color: string }>>([])
const loading = ref(false)
const loadingMore = ref(false)

const hasMore = computed(() => rows.value.length < total.value)

const statusOptions = [
  { title: 'Все статусы', value: '' },
  { title: 'Новая', value: 'new' },
  { title: 'Подтверждена', value: 'confirmed' },
  { title: 'Завершена', value: 'completed' },
  { title: 'Отменена', value: 'cancelled' },
  { title: 'Неявка', value: 'no_show' },
]

const hallOptions = computed(() => [
  { title: 'Все залы', value: '' },
  ...halls.value.map(h => ({ title: h.name, value: h.id })),
])

const buildParams = () => {
  const params: Record<string, any> = {}
  if (filters.from) params.from = `${filters.from}T00:00:00`
  if (filters.to) params.to = `${filters.to}T23:59:59`
  if (filters.hallId) params.hallId = filters.hallId
  if (filters.status) params.status = filters.status
  if (filters.q) params.q = filters.q
  return params
}

// Залы меняются редко — тянем их один раз, а не на каждой странице списка.
const loadHalls = async () => {
  if (halls.value.length) return
  const hallList = await get<{ halls: any[] }>('halls/list')
  halls.value = (hallList?.halls || []).map(h => ({ id: h.id, name: h.name, color: h.color || '' }))
}

/**
 * Загрузка списка. `append` — догрузка следующей сотни при прокрутке: новые
 * строки добавляются к уже показанным, а не заменяют их.
 */
let requestSeq = 0
const load = async (append = false) => {
  if (append) {
    if (loading.value || loadingMore.value || !hasMore.value) return
    loadingMore.value = true
  } else {
    // Смена фильтров: гасим возможную догрузку и начинаем список заново.
    loadingMore.value = false
    loading.value = true
  }
  const seq = ++requestSeq
  try {
    const params = { ...buildParams(), limit: PAGE_SIZE, offset: append ? rows.value.length : 0 }
    const list = await get<any>('bookings/list', params)
    // Пока ответ шёл, фильтры сменились — этот результат устарел.
    if (seq !== requestSeq) return
    const batch = list?.bookings || []
    rows.value = append ? [...rows.value, ...batch] : batch
    total.value = list?.total || 0
    if (!append) await loadHalls()
  } finally {
    if (seq === requestSeq) {
      loading.value = false
      loadingMore.value = false
    }
  }
}

const hallColor = (id: string) => halls.value.find(h => h.id === id)?.color || 'var(--color-accent)'

await load()
watch(filters, () => { load() })

// --- Бесконечная прокрутка ---------------------------------------------------
// Следим за меткой в конце списка: как только она попадает в поле зрения,
// подгружаем следующую страницу. Наблюдатель создаётся лениво, чтобы к моменту
// появления метки в разметке он уже был готов.
const sentinel = ref<HTMLElement | null>(null)
let observer: IntersectionObserver | null = null

const ensureObserver = () => {
  if (observer || typeof IntersectionObserver === 'undefined') return observer
  observer = new IntersectionObserver((entries) => {
    if (entries.some(entry => entry.isIntersecting)) load(true)
  }, { rootMargin: '240px' })
  return observer
}

watch(sentinel, (el, prev) => {
  const obs = ensureObserver()
  if (!obs) return
  if (prev) obs.unobserve(prev)
  if (el) obs.observe(el)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
})

const resetFilters = () => {
  filters.from = ''
  filters.to = ''
  filters.hallId = ''
  filters.status = ''
  filters.q = ''
}

// --- Диалоги ---
const dialogOpen = ref(false)
const detailsOpen = ref(false)
const active = ref<any | null>(null)

const openNew = () => {
  active.value = null
  dialogOpen.value = true
}
const openBooking = (booking: any) => {
  active.value = booking
  detailsOpen.value = true
}

// Быстрое подтверждение заявки прямо из списка.
const busyId = ref('')
const confirm = async (booking: any) => {
  if (busyId.value) return
  busyId.value = booking._id
  try {
    await post('bookings/status', { id: booking._id, status: 'confirmed' })
    // Правим строку на месте: полная перезагрузка сбросила бы прокрутку к началу.
    booking.status = 'confirmed'
    success('Бронь подтверждена')
  } finally {
    busyId.value = ''
  }
}

const reload = async () => { await load() }

// Открытие формы по ?new=1 (кнопка «Новая бронь» с обзора).
onMounted(() => {
  if (!route.query.new) return
  openNew()
  const query = { ...route.query }
  delete query.new
  router.replace({ query })
})
</script>

<template lang="pug">
DashboardPage.grid
  .head
    div
      h1.title Брони
      p.sub Заявки, подтверждение и расписание залов
    .actions
      EButton(type="primary" @click="openNew")
        Icon(name="mdi:plus")
        span Новая бронь

  Card(type="alpha").filters
    EInput(v-model="filters.from" type="date" label="С")
    EInput(v-model="filters.to" type="date" label="По")
    ESelect(v-model="filters.hallId" label="Зал" :options="hallOptions")
    ESelect(v-model="filters.status" label="Статус" :options="statusOptions")
    EInput(v-model="filters.q" label="Поиск" placeholder="Имя или телефон")
    .filter-actions
      EButton(type="hollow" size="sm" @click="resetFilters") Сбросить
      EButton(type="hollow" size="sm" :disabled="loading" @click="reload") Обновить

  Card(type="alpha").list
    .list-head
      h2.list-title Список
      span.list-count {{ rows.length }} из {{ total }}
    DashboardEmpty(
      v-if="!rows.length && !loading"
      icon="mdi:calendar-blank-outline"
      title="Броней нет"
      text="Измените фильтры или создайте новую бронь."
    )
    .rows(v-else)
      .row(v-for="b in rows" :key="b._id")
        .row-main(@click="openBooking(b)")
          span.row-hall
            span.dot(:style="{ backgroundColor: hallColor(b.hallId) }")
            | {{ b.hallName || 'Зал' }}
          span.row-client {{ b.clientName || 'Без имени' }}{{ b.clientPhone ? ' · ' + b.clientPhone : '' }}
        .row-time(@click="openBooking(b)") {{ formatRange(b.startsAt, b.endsAt, tz) }}
        .row-tags(@click="openBooking(b)")
          DashboardStatusTag(:text="bookingStatusLabel(b.status)" :tone="bookingStatusTone(b.status)")
          DashboardStatusTag(:text="paymentStatusLabel(b.paymentStatus)" :tone="paymentStatusTone(b.paymentStatus)")
        .row-total {{ formatMoney(b.total, b.currency) }}
        .row-actions
          EButton(
            v-if="b.status === 'new'"
            size="sm"
            type="success"
            :disabled="busyId === b._id"
            @click="confirm(b)"
          ) Подтвердить
          EButton(size="sm" type="hollow" @click="openBooking(b)") Открыть

      //- Метка конца списка: попадает в вид — подгружаем следующую сотню.
      .sentinel(ref="sentinel" :class="{ busy: loadingMore }")
        template(v-if="loadingMore")
          Icon(name="mdi:loading")
          span Загружаем ещё…
        template(v-else-if="hasMore")
          EButton(size="sm" type="hollow" @click="load(true)") Показать ещё {{ Math.min(PAGE_SIZE, total - rows.length) }}

  DashboardBottomBar
    template(#left) Всего: {{ total }}
    template(#center) {{ loading ? 'Загрузка…' : 'Данные актуальны' }}
    EButton(size="sm" type="hollow" :disabled="loading" @click="reload") Обновить

  DashboardBookingDialog(v-model="dialogOpen" :halls="halls" @saved="reload")
  DashboardBookingDetails(v-model="detailsOpen" :booking="active" :halls="halls" @changed="reload")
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
  grid-template-columns repeat(auto-fit, minmax(9rem, 1fr))
  gap 0.75rem
  align-items end

.filter-actions
  display flex
  gap 0.5rem

.list
  grid-column 1/-1

.list-head
  display flex
  align-items baseline
  justify-content space-between
  gap 1rem
  margin-bottom 0.75rem

.list-title
  margin 0
  font-size var(--type-lg)

.list-count
  font-size var(--type-sm)
  color var(--color-text-muted)

// Список — один грид, строки делят его колонки через `subgrid`: иначе три `auto`
// колонки подгонялись бы под содержимое каждой строки отдельно и «плыли».
.rows
  display grid
  grid-template-columns minmax(0, 1.6fr) minmax(0, 1.4fr) auto auto auto
  column-gap 1rem

.row
  display grid
  grid-template-columns subgrid
  grid-column 1/-1
  align-items center
  padding 0.6rem 0
  border-top 1px solid var(--color-main-border)

.row-main
  display flex
  flex-direction column
  cursor pointer

.row-hall
  display inline-flex
  align-items center
  gap 0.45rem
  font-weight 600

.dot
  width 0.7rem
  height 0.7rem
  border-radius 50%

.row-client
  font-size 0.8rem
  color var(--color-text-muted)

.row-time
  font-size var(--type-sm)
  color var(--color-text-muted)
  cursor pointer

.row-tags
  display flex
  gap 0.35rem
  cursor pointer

.row-total
  font-weight 600
  white-space nowrap

.row-actions
  display flex
  gap 0.4rem
  justify-content flex-end

// Метка догрузки: занимает всю строку грида и центрирует кнопку или спиннер.
.sentinel
  grid-column 1/-1
  display flex
  align-items center
  justify-content center
  gap 0.6rem
  padding 1rem 0
  font-size var(--type-sm)
  color var(--color-text-muted)
  &.busy :deep(svg)
    animation spin 1s linear infinite

@keyframes spin
  to
    transform rotate(360deg)

@media (max-width: 900px)
  .rows
    grid-template-columns 1fr auto
</style>
