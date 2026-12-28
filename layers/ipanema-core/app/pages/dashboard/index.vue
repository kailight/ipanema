<script setup lang="ts">
// Обзор кабинета: счётчики бизнеса и последние брони. Точка входа после входа.
definePageMeta({ layout: 'dashboard' })

const { get } = useApi()
const { business, counts, role, load } = useBusiness()
const { pageTitle } = useDashboard()

onMounted(() => { pageTitle.value = 'Обзор' })

const { data, refresh } = await useAsyncData('ipn-dashboard-home', async () => {
  await load()
  const bookings = await get<{ bookings: any[] }>('bookings/list', { limit: 8 })
  return { bookings: bookings?.bookings || [] }
}, { default: () => ({ bookings: [] }) })

const recent = computed(() => data.value?.bookings || [])
const tz = computed(() => business.value?.timezone || 'Europe/Moscow')

const cards = computed(() => [
  { icon: 'mdi:book-open-blank-variant', label: 'Будущие брони', value: counts.value.bookingsUpcoming ?? 0, tone: 'accent', to: '/dashboard/bookings' },
  { icon: 'mdi:door-open', label: 'Активные залы', value: counts.value.halls ?? 0, tone: 'default', to: '/dashboard/halls' },
  { icon: 'mdi:cash-multiple', label: 'Тарифные правила', value: counts.value.tariffs ?? 0, tone: 'default', to: '/dashboard/tariffs' },
  { icon: 'mdi:account-group-outline', label: 'Клиенты', value: counts.value.clients ?? 0, tone: 'default', to: '/dashboard/clients' },
  { icon: 'mdi:upload-network-outline', label: 'События к отправке', value: counts.value.pendingEvents ?? 0, tone: 'warning', to: '/dashboard/integrations' },
  { icon: 'mdi:map-marker-multiple-outline', label: 'Площадки', value: counts.value.locations ?? 0, tone: 'default', to: '/dashboard/settings' },
])

const quickLinks = [
  { icon: 'mdi:calendar-plus', label: 'Новая бронь', to: '/dashboard/bookings?new=1' },
  { icon: 'mdi:repeat', label: 'Серия занятий', to: '/dashboard/series' },
  { icon: 'mdi:file-document-edit-outline', label: 'Страницы', to: '/dashboard/pages' },
  { icon: 'mdi:cog-outline', label: 'Настройки', to: '/dashboard/settings' },
]
</script>

<template lang="pug">
DashboardPage.grid
  .head
    div
      h1.title {{ business?.name || 'Кабинет' }}
      p.sub {{ role === 'owner' ? 'Владелец' : 'Сотрудник' }} · {{ business?.slug }}
    .links
      NuxtLink.link(v-for="l in quickLinks" :key="l.to" :to="l.to")
        Icon(:name="l.icon")
        span {{ l.label }}

  DashboardStatCard(
    v-for="c in cards"
    :key="c.label"
    :icon="c.icon"
    :label="c.label"
    :value="c.value"
    :tone="c.tone"
  )

  Card(type="alpha").recent
    .recent-head
      h2.recent-title Последние брони
      NuxtLink.recent-link(to="/dashboard/bookings") Все брони
      .spacer
      EButton(size="sm" type="hollow" @click="refresh()") Обновить
    DashboardEmpty(
      v-if="!recent.length"
      icon="mdi:calendar-blank-outline"
      title="Броней пока нет"
      text="Создайте первую бронь или поделитесь публичной страницей с клиентами."
    )
    .rows(v-else)
      NuxtLink.row(v-for="b in recent" :key="b._id" to="/dashboard/bookings")
        .row-main
          span.row-hall {{ b.hallName || 'Зал' }}
          span.row-client {{ b.clientName || 'Без имени' }}
        .row-time {{ formatRange(b.startsAt, b.endsAt, tz) }}
        DashboardStatusTag(:text="bookingStatusLabel(b.status)" :tone="bookingStatusTone(b.status)")
        .row-total {{ formatMoney(b.total, b.currency) }}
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

.links
  display flex
  flex-wrap wrap
  gap 0.5rem

.link
  display inline-flex
  align-items center
  gap 0.4rem
  min-height 2.2rem
  padding 0 0.85rem
  border 1px solid var(--color-main-border)
  border-radius 999px
  color var(--color-text)
  font-size var(--type-sm)
  font-weight 600
  text-decoration none
  &:hover
    border-color var(--color-accent)

.recent
  grid-column 1/-1

.recent-head
  display flex
  align-items center
  gap 0.75rem
  margin-bottom 0.75rem

.recent-title
  margin 0
  font-size var(--type-lg)

.recent-link
  font-size var(--type-sm)
  color var(--color-accent)

.spacer
  flex 1

.rows
  display flex
  flex-direction column

.row
  display grid
  grid-template-columns 2fr 2fr auto auto
  align-items center
  gap 1rem
  padding 0.6rem 0.25rem
  border-top 1px solid var(--color-main-border)
  text-decoration none
  color var(--color-text)
  &:hover
    background-color var(--color-main-soft)

.row-main
  display flex
  flex-direction column

.row-hall
  font-weight 600

.row-client
  font-size 0.8rem
  color var(--color-text-muted)

.row-time
  font-size var(--type-sm)
  color var(--color-text-muted)

.row-total
  font-weight 600

@media (max-width: 640px)
  .row
    grid-template-columns 1fr auto
</style>
