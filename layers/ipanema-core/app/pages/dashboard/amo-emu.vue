<script setup lang="ts">
// Имитация amoCRM (ТЗ 3.5): страница играет роль внешней CRM.
//
// Настоящая CRM принимала бы наши вебхуки у себя и меняла бронь через наш API.
// Здесь обе стороны живут в приложении, поэтому проверку можно провести честно:
// приёмник сверяет подпись и отсекает повторы (уникальный индекс), а кнопка
// «Отправить событие» зовёт `POST /api/hooks/inbound` с токеном доступа.
definePageMeta({ layout: 'dashboard' })

const { get, post } = useApi()
const { success, error } = useToaster()
const { pageTitle } = useDashboard()

onMounted(() => { pageTitle.value = 'Имитация amoCRM' })

// Варианты для `ESelect`: он читает `title` для подписи и `value` для значения.
const EVENT_TYPES = [
  { title: 'Пинг', value: 'ping' },
  { title: 'Бронь отменена', value: 'booking.cancelled' },
  { title: 'Оплата', value: 'booking.payment_changed' },
  { title: 'Бронь изменена', value: 'booking.updated' },
]

// Подписи для журнала: сюда входят и типы, которые приходят к нам (например
// `booking.created`), хотя отправить их обратно нельзя.
const EVENT_LABELS: Record<string, string> = {
  ping: 'Пинг',
  'booking.created': 'Бронь создана',
  'booking.updated': 'Бронь изменена',
  'booking.cancelled': 'Бронь отменена',
  'booking.payment_changed': 'Оплата',
  'booking.paid': 'Оплата',
}

const state = ref<any>(null)
const loading = ref(false)

const load = async () => {
  loading.value = true
  try {
    state.value = await get<any>('amo/state')
  } finally {
    loading.value = false
  }
}

await load()

const system = computed(() => state.value?.system || null)
const subscription = computed(() => state.value?.subscription || null)
const deliveries = computed<any[]>(() => state.value?.deliveries || [])
const outbound = computed<any[]>(() => state.value?.outbound || [])
const inbound = computed<any[]>(() => state.value?.inbound || [])

// --- настройки подключения ---
// Токен и секрет показываются только владельцу и по умолчанию замаскированы:
// это те же данные, что лежали бы в настройках чужой CRM.
const reveal = reactive({ token: false, secret: false })

const mask = (value?: string) => {
  const text = String(value || '')
  if (!text) return '—'
  const tail = text.slice(-4)
  return `${text.slice(0, 6)}${'•'.repeat(8)}${tail}`
}

const eventLabel = (value: string) => EVENT_LABELS[value] || value

// --- отправка события «внешней системой» ---
const sendForm = reactive({ type: 'ping', bookingId: '', externalId: '' })
const sendBusy = ref(false)
const lastSend = ref<any>(null)

const sendEvent = async () => {
  if (sendBusy.value) return
  sendBusy.value = true
  try {
    const payload: Record<string, any> = {}
    if (sendForm.bookingId.trim()) payload.bookingId = sendForm.bookingId.trim()
    const result = await post<any>('amo/send', {
      type: sendForm.type,
      externalId: sendForm.externalId.trim() || undefined,
      payload,
    })
    lastSend.value = result
    if (result?.ok) success(`Доставлено (HTTP ${result.statusCode})`)
    else error(`Не доставлено: ${result?.error || 'ошибка'}`)
    await load()
  } finally {
    sendBusy.value = false
  }
}

// Повторная отправка с тем же внешним id показывает идемпотентность: приёмник
// отвечает `duplicate: true` и не меняет бронь второй раз.
const repeatLast = async () => {
  if (!lastSend.value?.request?.externalId) return
  sendForm.type = lastSend.value.request.type
  sendForm.externalId = lastSend.value.request.externalId
  sendForm.bookingId = lastSend.value.request.payload?.bookingId || ''
  await sendEvent()
}

// --- журнал принятых вебхуков ---
const openDelivery = ref<string | null>(null)
const toggleDelivery = (id: string) => {
  openDelivery.value = openDelivery.value === id ? null : id
}

const pretty = (raw?: string) => {
  try { return JSON.stringify(JSON.parse(String(raw || '{}')), null, 2) } catch { return String(raw || '') }
}

// --- сброс журнала ---
const resetBusy = ref(false)
const reset = async () => {
  if (resetBusy.value) return
  resetBusy.value = true
  try {
    const result = await post<any>('amo/reset')
    success(`Очищено событий: ${result?.deleted ?? 0}`)
    openDelivery.value = null
    await load()
  } finally {
    resetBusy.value = false
  }
}

// --- автообновление журнала ---
const autoRefresh = ref(false)
let timer: ReturnType<typeof setInterval> | null = null

const stopTimer = () => {
  if (timer) { clearInterval(timer); timer = null }
}

watch(autoRefresh, (on) => {
  stopTimer()
  if (on) timer = setInterval(() => { load() }, 5000)
})

onBeforeUnmount(stopTimer)

const statusTone = (status: string) => {
  if (status === 'delivered' || status === 'processed') return 'success'
  if (status === 'failed' || status === 'rejected') return 'danger'
  if (status === 'pending') return 'warning'
  return 'muted'
}
</script>

<template lang="pug">
DashboardPage.grid
  .head
    div
      h1.title Имитация amoCRM
      p.sub Приёмник вебхуков и обратные вызовы внешней системы
    .actions
      EButton(size="sm" type="hollow" :disabled="loading" @click="load") Обновить
      EButton(size="sm" type="danger" :disabled="resetBusy" @click="reset") Очистить журнал

  DashboardHint
    | Эта страница — «внешняя сторона» из ТЗ 3.5: она принимает наши вебхуки
    | (проверка подписи и идемпотентность) и сама меняет бронь через наш API.
    | Подписку и токены настраивают в разделе
    NuxtLink.link(to="/dashboard/integrations")  Интеграции
    | .

  Card(type="alpha").panel(v-if="system")
    h2.panel-title Подключение
    p.dim Адрес, токен и секрет имитации. В настоящей CRM эти значения хранились бы на её стороне.
    .kv
      .row
        span.k Приёмник вебхуков
        span.v.mono {{ system.receiveUrl }}
      .row
        span.k Адрес системы
        span.v.mono {{ system.baseUrl }}
      .row
        span.k Токен доступа
        span.v.mono(v-if="reveal.token") {{ system.token }}
        span.v.mono(v-else) {{ mask(system.token) }}
        EButton(size="sm" type="hollow" @click="reveal.token = !reveal.token") {{ reveal.token ? 'Скрыть' : 'Показать' }}
      .row
        span.k Секрет подписи
        span.v.mono(v-if="reveal.secret") {{ system.secret }}
        span.v.mono(v-else) {{ mask(system.secret) }}
        EButton(size="sm" type="hollow" @click="reveal.secret = !reveal.secret") {{ reveal.secret ? 'Скрыть' : 'Показать' }}
      .row
        span.k Подписка
        span.v.mono {{ system.subscriptionId || '—' }}
    .sub-tags(v-if="subscription")
      DashboardStatusTag(v-for="e in subscription.events" :key="e" :text="eventLabel(e)" tone="muted")
      DashboardStatusTag(
        :text="subscription.status === 'active' ? 'Активна' : 'Выключена'"
        :tone="subscription.status === 'active' ? 'success' : 'muted'"
      )

  Card(type="alpha").panel(v-else)
    h2.panel-title Подключение
    DashboardEmpty(
      icon="mdi:connection"
      title="Имитация не настроена"
      text="Запустите pnpm seed — скрипт создаст подписку, токен и настройки внешней системы."
    )

  Card(type="alpha").panel
    h2.panel-title Отправить событие
    p.dim «Внешняя система» зовёт наш `POST /api/hooks/inbound` с токеном доступа. Пустой внешний id генерируется заново; тот же id повторно показывает идемпотентность.
    .send-grid
      ESelect(v-model="sendForm.type" label="Тип события" :options="EVENT_TYPES")
      EInput(v-model="sendForm.bookingId" label="ID брони" placeholder="из раздела «Брони»")
      EInput(v-model="sendForm.externalId" label="Внешний id" placeholder="пусто — сгенерируется")
    .panel-actions
      EButton(size="sm" type="primary" :disabled="sendBusy" @click="sendEvent") Отправить
      EButton(size="sm" type="hollow" :disabled="sendBusy || !lastSend" @click="repeatLast") Повторить последнее
    .result(v-if="lastSend")
      .result-head
        DashboardStatusTag(
          :text="lastSend.ok ? 'HTTP ' + lastSend.statusCode : 'Не доставлено'"
          :tone="lastSend.ok ? 'success' : 'danger'"
        )
        span.v.mono {{ lastSend.request?.url }}
        DashboardStatusTag(
          v-if="lastSend.response && lastSend.response.duplicate"
          text="duplicate"
          tone="warning"
        )
      pre.body {{ JSON.stringify(lastSend.response ?? lastSend.error ?? {}, null, 2) }}

  Card(type="alpha").panel
    h2.panel-title Журнал принятых вебхуков
    DashboardEmpty(
      v-if="!deliveries.length"
      icon="mdi:webhook"
      title="Журнал пуст"
      text="Создайте бронь в кабинете — приёмник примет событие и запишет его сюда."
    )
    .table(v-else)
      .tri.tri-head
        span.td Событие
        span.td Тип
        span.td Подпись
        span.td Повторы
        span.td Получено
        span.td
      template(v-for="row in deliveries" :key="row.id")
        .tri
          span.td.td-mono {{ row.eventId }}
          span.td {{ eventLabel(row.type) }}
          span.td
            DashboardStatusTag(:text="row.valid ? 'Принята' : 'Отклонена'" :tone="row.valid ? 'success' : 'danger'")
          span.td {{ row.duplicates }}
          span.td {{ row.receivedAt ? formatDateTime(row.receivedAt) : '—' }}
          span.td.td-actions
            EButton(size="sm" type="hollow" @click="toggleDelivery(row.id)") {{ openDelivery === row.id ? 'Скрыть' : 'Тело' }}
        pre.body(v-if="openDelivery === row.id") {{ pretty(row.body) }}

  Card(type="alpha").panel
    h2.panel-title Исходящие доставки
    DashboardEmpty(v-if="!outbound.length" icon="mdi:upload-network-outline" title="Пусто" text="Событий пока не отправлялось.")
    .table(v-else)
      .tri.tri-head
        span.td Тип
        span.td Статус
        span.td Попытки
        span.td Создано
      .tri(v-for="row in outbound" :key="row.id")
        span.td {{ eventLabel(row.type) }}
        span.td
          DashboardStatusTag(:text="row.status" :tone="statusTone(row.status)")
        span.td {{ row.attempts }}
        span.td {{ row.createdAt ? formatDateTime(row.createdAt) : '—' }}

  Card(type="alpha").panel
    h2.panel-title Принятые обратные вызовы
    DashboardEmpty(v-if="!inbound.length" icon="mdi:download-network-outline" title="Пусто" text="Обратных вызовов не было.")
    .table(v-else)
      .tri.tri-head
        span.td Источник
        span.td Тип
        span.td Статус
        span.td Внешний id
        span.td Получено
      .tri(v-for="row in inbound" :key="row.id")
        span.td {{ row.source }}
        span.td {{ eventLabel(row.type) }}
        span.td
          DashboardStatusTag(:text="row.status" :tone="statusTone(row.status)")
        span.td.td-mono {{ row.externalId }}
        span.td {{ row.receivedAt ? formatDateTime(row.receivedAt) : '—' }}

  DashboardBottomBar
    template(#left) Событий в журнале: {{ deliveries.length }}
    template(#center) {{ loading ? 'Загрузка…' : (state && state.checkedAt ? 'Обновлено ' + formatDateTime(state.checkedAt) : '') }}
    EButton(
      size="sm"
      :type="autoRefresh ? 'primary' : 'hollow'"
      @click="autoRefresh = !autoRefresh"
    ) Автообновление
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

.dim
  margin 0.5rem 0 0
  font-size 0.85rem
  color var(--color-text-muted)

.kv
  display flex
  flex-direction column
  margin-top 0.75rem

.row
  display grid
  grid-template-columns 12rem minmax(0, 1fr) auto
  align-items center
  gap 0.75rem
  padding 0.4rem 0
  border-top 1px solid var(--color-main-border)

.k
  font-size var(--type-sm)
  color var(--color-text-muted)

.v
  font-size var(--type-sm)
  overflow hidden
  text-overflow ellipsis
  white-space nowrap
  min-width 0

.mono
  font-family monospace

.sub-tags
  display flex
  flex-wrap wrap
  gap 0.3rem
  margin-top 0.75rem

.send-grid
  display grid
  grid-template-columns repeat(auto-fit, minmax(14rem, 1fr))
  gap 0.75rem
  margin-top 0.75rem

.panel-actions
  display flex
  gap 0.5rem
  margin-top 0.75rem

.result
  margin-top 0.75rem

.result-head
  display flex
  flex-wrap wrap
  align-items center
  gap 0.6rem
  margin-bottom 0.4rem

.body
  margin 0.4rem 0 0
  padding 0.6rem 0.8rem
  border-radius 0.4rem
  background-color var(--color-surface-muted)
  font-family monospace
  font-size 0.8rem
  line-height 1.45
  white-space pre-wrap
  word-break break-all
  overflow-x auto

// Таблица — один грид, строки делят его колонки через `subgrid`, поэтому ячейки
// выстраиваются по вертикали между всеми строками (последняя колонка `auto` не
// подгоняется под каждую строку отдельно).
.table
  display grid
  grid-template-columns minmax(0, 1.6fr) minmax(0, 1fr) minmax(0, 0.8fr) 5rem minmax(0, 1fr) auto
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
  min-width 0

.td-mono
  font-family monospace

.td-actions
  display flex
  justify-content flex-end
</style>
