<script setup lang="ts">
import dayjs from 'dayjs'

/**
 * Личный кабинет клиента (ТЗ 3.4): свои брони и самостоятельная отмена.
 *
 * Один компонент обслуживает два адреса. На поддомене бизнеса
 * (`example.localhost/cabinet`) кабинет тенант-специфичен: показываем только
 * брони этого зала. На основном домене зала нет, поэтому показываем **все** брони
 * клиента, помечая каждый зал, — так работают клиенты, у которых брони в разных
 * компаниях (ТЗ 3.4.5), и не нужен вход на каждом поддомене отдельно.
 */
definePageMeta({ layout: 'default' })

const { get, post } = useApi()
const { success } = useToaster()
const { slug: tenantSlug } = useTenant()
const { business } = usePublicBusinessCard()

const slug = computed(() => tenantSlug.value || '')
const onTenant = computed(() => Boolean(tenantSlug.value))
const tz = computed(() => business.value?.timezone || 'Europe/Moscow')
const currency = computed(() => business.value?.currency || 'RUB')
const cancelBeforeHours = computed(() => Number(business.value?.bookingSettings?.cancelBeforeHours || 0))

const query = computed(() => (onTenant.value ? { business: slug.value } : undefined))

const { data, pending } = await useAsyncData(
  () => `ipn-cabinet:${onTenant.value ? slug.value : 'all'}`,
  () => get<any>('client/bookings', query.value).catch(() => null),
  { watch: [slug] },
)

const authed = computed(() => Boolean(data.value))
const bookings = computed<any[]>(() => data.value?.bookings || [])
const businesses = computed<any[]>(() => data.value?.businesses || [])
const heading = computed(() => (onTenant.value ? business.value?.name || '' : 'Все ваши залы'))

// Ссылка на публичную страницу зала — на поддомене бизнеса.
const requestUrl = useRequestURL()
const venueUrl = (target: string) => {
  const proto = requestUrl.protocol || 'http:'
  const [hostname, port] = requestUrl.host.split(':')
  const parts = hostname.split('.')
  let base = hostname
  if (parts.length === 2 && parts[1] === 'localhost') base = 'localhost'
  else if (parts.length > 2) base = parts.slice(-2).join('.')
  return `${proto}//${target}.${base}${port ? ':' + port : ''}/`
}

// --- Разделение на предстоящие и прошедшие ----------------------------------
const upcoming = computed(() => bookings.value
  .filter(b => ['new', 'confirmed'].includes(b.status) && !dayjs(b.endsAt).isBefore(dayjs()))
  .sort((a, b) => dayjs(a.startsAt).valueOf() - dayjs(b.startsAt).valueOf()))
const past = computed(() => bookings.value
  .filter(b => !upcoming.value.includes(b))
  .sort((a, b) => dayjs(b.startsAt).valueOf() - dayjs(a.startsAt).valueOf()))

// --- Отмена ------------------------------------------------------------------
// Срок отмены приходит от бизнеса брони; на поддомене — из настроек этого зала.
const canCancel = (booking: any) => {
  if (!['new', 'confirmed'].includes(booking.status)) return false
  if (dayjs(booking.startsAt).isBefore(dayjs())) return false
  const hours = booking.business?.cancelBeforeHours ?? cancelBeforeHours.value
  if (hours > 0 && dayjs().isAfter(dayjs(booking.startsAt).subtract(hours, 'hour'))) return false
  return true
}

const activeCancel = ref<any | null>(null)
const cancelling = ref(false)
const dialogOpen = computed({
  get: () => Boolean(activeCancel.value),
  set: (value: boolean) => { if (!value) activeCancel.value = null },
})
const cancelMessage = computed(() => {
  const booking = activeCancel.value
  if (!booking) return ''
  return `${booking.hallName || 'Зал'}, ${formatRange(booking.startsAt, booking.endsAt, tz.value)}. Бронь будет отменена, время освободится.`
})

const askCancel = (booking: any) => { activeCancel.value = booking }

const doCancel = async () => {
  const booking = activeCancel.value
  if (!booking || cancelling.value) return
  cancelling.value = true
  try {
    await post('client/cancel', { id: booking._id })
    booking.status = 'cancelled'
    success('Бронь отменена')
    activeCancel.value = null
  } finally {
    cancelling.value = false
  }
}

useHead(() => ({ title: 'Мои брони — Ipanema' }))
</script>

<template lang="pug">
.wrap.theme-scope
  header.head
    Eyebrow Личный кабинет
    h1.title Мои брони
    p.sub(v-if="heading") {{ heading }}

  //- Гость: кабинет открыт, но вход ещё не выполнен
  Card(type="alpha").gate(v-if="!authed && !pending")
    Icon.gate-icon(name="mdi:account-lock-outline")
    h2.gate-title Войдите, чтобы увидеть брони
    p.gate-text Вход по номеру телефона — код придёт в сообщении.
    EButton(type="primary" @click="$router.push({ path: '/login', query: { next: '/cabinet' } })") Войти

  .loading(v-else-if="pending")
    Icon(name="mdi:loading")
    span Загружаем брони…

  template(v-else)
    //- На основном домене: ссылки на публичные страницы тех залов, где есть брони
    .venues(v-if="!onTenant && businesses.length")
      span.venues-label Ваши залы:
      NuxtLink.venue(v-for="b in businesses" :key="b.slug" :to="venueUrl(b.slug)") {{ b.name }}

    DashboardEmpty(
      v-if="!bookings.length"
      icon="mdi:calendar-blank-outline"
      title="Броней пока нет"
      text="Когда вы забронируете зал, заявка появится здесь."
    )

    section(v-if="upcoming.length").block
      h2.block-title Предстоящие
      .cards
        Card(v-for="b in upcoming" :key="b._id" type="alpha").booking
          .booking-head
            span.booking-hall
              span.dot(:style="{ backgroundColor: b.hallColor || 'var(--color-accent)' }")
              | {{ b.hallName || 'Зал' }}
            DashboardStatusTag(:text="bookingStatusLabel(b.status)" :tone="bookingStatusTone(b.status)")
          .booking-venue(v-if="!onTenant && b.business")
            NuxtLink(:to="venueUrl(b.business.slug)") {{ b.business.name }}
          .booking-time {{ formatRange(b.startsAt, b.endsAt, tz) }}
          .booking-foot
            span.booking-total {{ formatMoney(b.total, b.currency || currency) }}
            EButton(
              v-if="canCancel(b)"
              size="sm"
              type="danger"
              @click="askCancel(b)"
            ) Отменить

    section(v-if="past.length").block
      h2.block-title Прошедшие
      .cards
        Card(v-for="b in past" :key="b._id" type="alpha").booking.past
          .booking-head
            span.booking-hall {{ b.hallName || 'Зал' }}
            DashboardStatusTag(:text="bookingStatusLabel(b.status)" :tone="bookingStatusTone(b.status)")
          .booking-venue(v-if="!onTenant && b.business")
            NuxtLink(:to="venueUrl(b.business.slug)") {{ b.business.name }}
          .booking-time {{ formatRange(b.startsAt, b.endsAt, tz) }}
          .booking-foot
            span.booking-total {{ formatMoney(b.total, b.currency || currency) }}

    p.note(v-if="onTenant && cancelBeforeHours > 0") Отмена возможна не позднее чем за {{ cancelBeforeHours }} ч до начала.

  ConfirmDialog(
    v-model="dialogOpen"
    title="Отменить бронь?"
    :message="cancelMessage"
    cancel-label="Оставить"
    confirm-label="Отменить бронь"
    :busy="cancelling"
    @confirm="doCancel"
  )
</template>

<style lang="stylus" scoped>
.wrap
  width 100%
  max-width 60rem
  margin 0 auto
  padding calc(var(--navbar-height) + 2.5rem) 2rem 4rem

.head
  margin-bottom 1.5rem

.title
  margin 0.35rem 0 0.35rem
  font-size clamp(1.7rem, 4vw, 2.4rem)
  font-weight 700

.sub
  margin 0
  color var(--color-text-muted)

.gate
  display flex
  flex-direction column
  align-items center
  gap 0.6rem
  text-align center
  padding 2.5rem 1.5rem

.gate-icon
  font-size 3rem
  color var(--color-main-text)

.gate-title
  margin 0
  font-size var(--type-xl)

.gate-text
  margin 0 0 0.5rem
  color var(--color-text-muted)

.loading
  display flex
  align-items center
  gap 0.6rem
  justify-content center
  padding 2rem
  color var(--color-text-muted)
  :deep(svg)
    animation spin 1s linear infinite

@keyframes spin
  to
    transform rotate(360deg)

.venues
  display flex
  flex-wrap wrap
  align-items center
  gap 0.5rem 0.75rem
  margin-bottom 1.5rem
  font-size var(--type-sm)

.venues-label
  color var(--color-text-muted)

.venue
  padding 0.2rem 0.6rem
  border 1px solid var(--color-main-border)
  border-radius 999px
  text-decoration none
  color var(--color-text)
  &:hover
    border-color var(--color-accent)

.block
  margin-bottom 2rem

.block-title
  margin 0 0 0.75rem
  font-size var(--type-lg)

.cards
  display grid
  grid-template-columns repeat(auto-fill, minmax(16rem, 1fr))
  gap 1rem
  align-items stretch

// Карточки одного ряда — одной высоты, подвал прижат к низу, поэтому цена и
// кнопка отмены стоят на одной линии во всём ряду.
.booking
  display flex
  flex-direction column
  gap 0.4rem

.booking-head
  display flex
  align-items center
  justify-content space-between
  gap 0.5rem

.booking-hall
  display inline-flex
  align-items center
  gap 0.45rem
  font-weight 600

.dot
  width 0.7rem
  height 0.7rem
  border-radius 50%

.booking-venue
  font-size var(--type-sm)
  a
    color var(--color-main-text)
    text-decoration none
    &:hover
      text-decoration underline

.booking-time
  font-size var(--type-sm)
  color var(--color-text-muted)

.booking-foot
  display flex
  align-items center
  justify-content space-between
  gap 0.5rem
  margin-top auto
  padding-top 0.75rem
  border-top 1px solid var(--color-main-border)

.booking-total
  font-weight 700

.booking.past
  opacity 0.75

.note
  margin-top 1rem
  font-size var(--type-sm)
  color var(--color-text-muted)
</style>
