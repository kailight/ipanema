<script setup lang="ts">
// Интеграции (ТЗ 3.5): API-токены, вебхук-подписки и журнал событий.
definePageMeta({ layout: 'dashboard' })

const { get, post } = useApi()
const { success, error } = useToaster()
const { pageTitle } = useDashboard()

onMounted(() => { pageTitle.value = 'Интеграции' })

const EVENT_TYPES = [
  { value: 'booking.created', label: 'Бронь создана' },
  { value: 'booking.updated', label: 'Бронь изменена' },
  { value: 'booking.cancelled', label: 'Бронь отменена' },
  { value: 'booking.payment_changed', label: 'Оплата' },
]

const tokens = ref<any[]>([])
const subscriptions = ref<any[]>([])
const events = ref<{ outbound: any[], inbound: any[], log: any[] }>({ outbound: [], inbound: [], log: [] })
const loading = ref(false)

const load = async () => {
  loading.value = true
  try {
    const [t, s, e] = await Promise.all([
      get<any>('integrations/tokens'),
      get<any>('integrations/subscriptions'),
      get<any>('integrations/events', { limit: 30 }),
    ])
    tokens.value = t?.tokens || []
    subscriptions.value = s?.subscriptions || []
    events.value = { outbound: e?.outbound || [], inbound: e?.inbound || [], log: e?.log || [] }
  } finally {
    loading.value = false
  }
}

await load()

// --- Токены ---
const tokenOpen = ref(false)
const tokenName = ref('')
const tokenBusy = ref(false)
const freshToken = ref('')

const createToken = async () => {
  if (tokenBusy.value) return
  tokenBusy.value = true
  try {
    const data = await post<{ token: string }>('integrations/token-create', { name: tokenName.value })
    freshToken.value = data?.token || ''
    success('Токен создан')
    tokenName.value = ''
    await load()
  } finally {
    tokenBusy.value = false
  }
}

const closeToken = () => { tokenOpen.value = false; freshToken.value = '' }

const revokeToken = async (token: any) => {
  await post('integrations/token-revoke', { id: token.id })
  success('Токен отозван')
  await load()
}

// --- Подписки ---
const subOpen = ref(false)
const subBusy = ref(false)
const subForm = reactive({ url: '', events: [] as string[] })
const newSecret = ref('')

const openSubNew = () => {
  subForm.url = ''
  subForm.events = EVENT_TYPES.map(e => e.value)
  newSecret.value = ''
  subOpen.value = true
}

const toggleEvent = (value: string) => {
  const index = subForm.events.indexOf(value)
  if (index === -1) subForm.events.push(value)
  else subForm.events.splice(index, 1)
}

const saveSubscription = async () => {
  if (subBusy.value) return
  if (!subForm.events.length) return error('Выберите события')
  subBusy.value = true
  try {
    const data = await post<{ secret?: string | null }>('integrations/subscription-save', {
      url: subForm.url,
      events: subForm.events,
    })
    newSecret.value = data?.secret || ''
    success('Подписка сохранена')
    await load()
    if (!newSecret.value) subOpen.value = false
  } finally {
    subBusy.value = false
  }
}

const testSubscription = async (subscription: any) => {
  const data = await post<any>('integrations/subscription-test', { id: subscription._id })
  if (data?.ok) success(`Пинг доставлен (HTTP ${data.statusCode})`)
  else error(`Пинг не прошёл: ${data?.error || 'ошибка'}`)
  await load()
}

const deleteSubscription = async (subscription: any) => {
  await post('integrations/subscription-delete', { id: subscription._id })
  success('Подписка удалена')
  await load()
}

const eventLabel = (value: string) => EVENT_TYPES.find(e => e.value === value)?.label || value
const statusTone = (status: string) => {
  if (status === 'delivered' || status === 'applied') return 'success'
  if (status === 'failed') return 'danger'
  if (status === 'pending') return 'warning'
  return 'muted'
}
</script>

<template lang="pug">
DashboardPage.grid
  .head
    div
      h1.title Интеграции
      p.sub Токены API, вебхуки и журнал событий
    .actions
      EButton(type="hollow" @click="openSubNew") Новая подписка
      EButton(type="primary" @click="tokenOpen = true") Новый токен

  DashboardHint
    | Приёмник событий amoCRM (имитация) открывается на странице
    NuxtLink.link(to="/dashboard/amo-emu")  Имитация amoCRM
    |  — там видно, как приходят вебхуки.

  Card(type="alpha").panel
    h2.panel-title Токены API
    DashboardEmpty(v-if="!tokens.length" icon="mdi:key-outline" title="Токенов нет" text="Создайте токен для внешней системы.")
    .table(v-else)
      .tri.tri-head
        span.td Имя
        span.td Префикс
        span.td Создан
        span.td
      .tri(v-for="t in tokens" :key="t.id")
        span.td.td-name {{ t.name }}
        span.td.td-mono {{ t.prefix }}…
        span.td {{ formatDate(t.createdAt) }}
        span.td.td-actions
          EButton(size="sm" type="danger" @click="revokeToken(t)") Отозвать

  Card(type="alpha").panel
    h2.panel-title Вебхук-подписки
    DashboardEmpty(v-if="!subscriptions.length" icon="mdi:webhook" title="Подписок нет" text="Подписка отправляет события вашей системы во внешнюю.")
    .sub(v-for="s in subscriptions" :key="s._id")
      .sub-main
        span.sub-url {{ s.url }}
        .sub-tags
          DashboardStatusTag(v-for="e in s.events" :key="e" :text="eventLabel(e)" tone="muted")
          DashboardStatusTag(:text="s.status === 'active' ? 'Активна' : 'Выключена'" :tone="s.status === 'active' ? 'success' : 'muted'")
        span.sub-last {{ s.lastDeliveryAt ? 'Последняя доставка: ' + formatDateTime(s.lastDeliveryAt) + (s.lastStatusCode ? ' · HTTP ' + s.lastStatusCode : '') : 'Доставок не было' }}
      .sub-actions
        EButton(size="sm" type="hollow" @click="testSubscription(s)") Тест
        EButton(size="sm" type="danger" @click="deleteSubscription(s)") Удалить

  Card(type="alpha").panel
    h2.panel-title Исходящие доставки
    DashboardEmpty(v-if="!events.outbound.length" icon="mdi:upload-network-outline" title="Пусто" text="Событий пока не отправлялось.")
    .table(v-else)
      .tri.tri-head
        span.td Тип
        span.td Статус
        span.td Попытки
        span.td Создано
      .tri(v-for="row in events.outbound" :key="row.id")
        span.td {{ eventLabel(row.type) }}
        span.td
          DashboardStatusTag(:text="row.status" :tone="statusTone(row.status)")
        span.td {{ row.attempts }}
        span.td {{ row.createdAt ? formatDateTime(row.createdAt) : '—' }}

  Card(type="alpha").panel
    h2.panel-title Принятые события
    DashboardEmpty(v-if="!events.inbound.length" icon="mdi:download-network-outline" title="Пусто" text="Входящих событий не было.")
    .table(v-else)
      .tri.tri-head
        span.td Источник
        span.td Тип
        span.td Статус
        span.td Внешний id
      .tri(v-for="row in events.inbound" :key="row.id")
        span.td {{ row.source }}
        span.td {{ row.type }}
        span.td
          DashboardStatusTag(:text="row.status" :tone="statusTone(row.status)")
        span.td.td-mono {{ row.externalId }}

  DashboardBottomBar
    template(#left) Токенов: {{ tokens.length }}
    template(#center) {{ loading ? 'Загрузка…' : 'Подписок: ' + subscriptions.length }}
    EButton(size="sm" type="hollow" :disabled="loading" @click="load") Обновить

  DashboardFormDialog(v-model="tokenOpen" title="Новый токен API" confirm-label="Создать" :busy="tokenBusy" @confirm="createToken")
    template(v-if="!freshToken")
      EInput(v-model="tokenName" label="Название" placeholder="CRM интеграция")
      p.dim Токен показывается один раз — сохраните его сразу.
    template(v-else)
      p.dim Скопируйте токен: он больше не будет показан.
      .token-box {{ freshToken }}
      .panel-actions
        EButton(type="hollow" @click="closeToken") Готово

  DashboardFormDialog(v-model="subOpen" :title="'Новая подписка'" :busy="subBusy" @confirm="saveSubscription")
    template(v-if="!newSecret")
      EInput(v-model="subForm.url" label="URL приёмника" placeholder="https://crm.example.com/hook")
      .events
        button.event(
          v-for="e in EVENT_TYPES"
          :key="e.value"
          type="button"
          :class="{ active: subForm.events.includes(e.value) }"
          @click="toggleEvent(e.value)"
        ) {{ e.label }}
    template(v-else)
      p.dim Подписка создана. Секрет для проверки подписи (показывается один раз):
      .token-box {{ newSecret }}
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

.link
  color var(--color-accent)

.panel
  grid-column 1/-1

.panel-title
  margin 0 0 0.75rem
  font-size var(--type-lg)

// Таблица — один грид, а строки делят его колонки через `subgrid`. Иначе каждая
// строка была бы отдельным гридом, и `auto` в последней колонке подгоняла бы
// ширины под содержимое строки: колонки «плавали» от строки к строке.
.table
  display grid
  grid-template-columns minmax(0, 1.5fr) minmax(0, 1.2fr) minmax(0, 1fr) auto
  column-gap 0.75rem

.tri
  display grid
  grid-template-columns subgrid
  grid-column 1/-1
  align-items center
  padding 0.45rem 0
  border-top 1px solid var(--color-main-border)

.tri-head
  border-top none
  padding-bottom 0.35rem
  border-bottom 1px solid var(--color-main-border)

.td
  font-size var(--type-sm)
  overflow hidden
  text-overflow ellipsis
  white-space nowrap

.td-name
  font-weight 600

.td-mono
  font-family monospace

.td-actions
  display flex
  justify-content flex-end

.sub
  display flex
  align-items flex-start
  justify-content space-between
  gap 1rem
  padding 0.6rem 0
  border-top 1px solid var(--color-main-border)

.sub-main
  display flex
  flex-direction column
  gap 0.35rem
  min-width 0

.sub-url
  font-weight 600
  overflow hidden
  text-overflow ellipsis

.sub-tags
  display flex
  flex-wrap wrap
  gap 0.3rem

.sub-last
  font-size 0.78rem
  color var(--color-text-muted)

.sub-actions
  display flex
  gap 0.4rem
  flex 0 0 auto

.events
  display flex
  flex-wrap wrap
  gap 0.4rem
  margin-top 0.5rem

.event
  padding 0.3rem 0.7rem
  border-radius 999px
  border 1px solid var(--color-main-border)
  background none
  color var(--color-text-muted)
  font-size 0.8rem
  cursor pointer
  &.active
    border-color var(--color-accent)
    color var(--color-text)

.token-box
  margin 0.5rem 0
  padding 0.6rem 0.8rem
  border-radius 0.4rem
  background-color var(--color-surface-muted)
  font-family monospace
  font-size 0.85rem
  word-break break-all

.dim
  margin 0.5rem 0 0
  font-size 0.85rem
  color var(--color-text-muted)

.panel-actions
  display flex
  gap 0.5rem
  margin-top 0.75rem
</style>
