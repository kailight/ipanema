<script setup lang="ts">
// Настройки (ТЗ 3.2): параметры бизнеса, правила бронирования и площадки.
// Менять бизнес может только владелец — остальным поля показываются только для чтения.
definePageMeta({ layout: 'dashboard' })

const { get, post } = useApi()
const { success, error } = useToaster()
const { pageTitle } = useDashboard()
const { business, role, load: loadBusiness } = useBusiness()

onMounted(() => { pageTitle.value = 'Настройки' })

const isOwner = computed(() => role.value === 'owner')

const form = reactive({
  name: '',
  slug: '',
  timezone: '',
  currency: '',
  defaultPricePerHour: 0,
  phone: '',
  email: '',
  address: '',
})

const booking = reactive({
  minDurationMinutes: 60,
  maxDurationMinutes: 480,
  slotStepMinutes: 30,
  bufferMinutes: 0,
  autoConfirm: true,
  cancelBeforeHours: 0,
})

watch(business, (value) => {
  if (!value) return
  form.name = value.name || ''
  form.slug = value.slug || ''
  form.timezone = value.timezone || 'Europe/Moscow'
  form.currency = value.currency || 'RUB'
  form.defaultPricePerHour = value.defaultPricePerHour ?? 0
  form.phone = value.contacts?.phone || ''
  form.email = value.contacts?.email || ''
  form.address = value.contacts?.address || ''
  const settings = value.bookingSettings || {}
  booking.minDurationMinutes = settings.minDurationMinutes ?? 60
  booking.maxDurationMinutes = settings.maxDurationMinutes ?? 480
  booking.slotStepMinutes = settings.slotStepMinutes ?? 30
  booking.bufferMinutes = settings.bufferMinutes ?? 0
  booking.autoConfirm = settings.autoConfirm !== false
  booking.cancelBeforeHours = settings.cancelBeforeHours ?? 0
}, { immediate: true })

const slotOptions = [
  { title: '15 минут', value: 15 },
  { title: '30 минут', value: 30 },
  { title: '60 минут', value: 60 },
]

const busy = ref(false)

const saveBusiness = async () => {
  if (busy.value) return
  if (!isOwner.value) return error('Настройки бизнеса меняет только владелец')
  busy.value = true
  try {
    await post('business/update', {
      name: form.name,
      slug: form.slug,
      timezone: form.timezone,
      currency: form.currency,
      defaultPricePerHour: Number(form.defaultPricePerHour) || 0,
      contacts: { phone: form.phone, email: form.email, address: form.address },
    })
    success('Настройки бизнеса сохранены')
    await loadBusiness(true)
  } finally {
    busy.value = false
  }
}

const saveBooking = async () => {
  if (busy.value) return
  if (!isOwner.value) return error('Правила бронирования меняет только владелец')
  busy.value = true
  try {
    await post('business/update', {
      bookingSettings: {
        minDurationMinutes: Number(booking.minDurationMinutes),
        maxDurationMinutes: Number(booking.maxDurationMinutes),
        slotStepMinutes: Number(booking.slotStepMinutes),
        bufferMinutes: Number(booking.bufferMinutes),
        autoConfirm: booking.autoConfirm,
        cancelBeforeHours: Number(booking.cancelBeforeHours),
      },
    })
    success('Правила бронирования сохранены')
    await loadBusiness(true)
  } finally {
    busy.value = false
  }
}

// --- Площадки ---
const locations = ref<any[]>([])
const locOpen = ref(false)
const locEditing = ref<any | null>(null)
const locBusy = ref(false)
const locForm = reactive({ name: '', address: '', timezone: '' })

const loadLocations = async () => {
  const data = await get<{ locations: any[] }>('locations/list')
  locations.value = data?.locations || []
}

await loadLocations()

const openLocNew = () => {
  locEditing.value = null
  locForm.name = ''
  locForm.address = ''
  locForm.timezone = form.timezone
  locOpen.value = true
}
const openLocEdit = (location: any) => {
  locEditing.value = location
  locForm.name = location.name
  locForm.address = location.address
  locForm.timezone = location.timezone || form.timezone
  locOpen.value = true
}

const saveLocation = async () => {
  if (locBusy.value) return
  if (!locForm.name || locForm.name.trim().length < 2) return error('Укажите название площадки')
  locBusy.value = true
  try {
    await post('locations/save', {
      id: locEditing.value?._id,
      name: locForm.name,
      address: locForm.address,
      timezone: locForm.timezone || form.timezone,
    })
    success('Площадка сохранена')
    locOpen.value = false
    await loadLocations()
  } finally {
    locBusy.value = false
  }
}
</script>

<template lang="pug">
DashboardPage.grid
  .head
    div
      h1.title Настройки
      p.sub Параметры бизнеса, бронирования и площадки

  DashboardHint(v-if="!isOwner") Настройки бизнеса доступны только владельцу. Вы вошли как сотрудник.

  Card(type="alpha").panel
    h2.panel-title Бизнес
    .grid
      EInput(v-model="form.name" label="Название" :disabled="!isOwner")
      EInput(v-model="form.slug" label="Адрес (slug)" hint="Поддомен публичной страницы" :disabled="!isOwner")
    .grid
      EInput(v-model="form.timezone" label="Таймзона" placeholder="Europe/Moscow" :disabled="!isOwner")
      EInput(v-model="form.currency" label="Валюта" placeholder="RUB" :disabled="!isOwner")
      EInput(v-model="form.defaultPricePerHour" type="number" label="Цена часа по умолчанию, ₽" :disabled="!isOwner")
    .grid
      EInput(v-model="form.phone" label="Телефон" :disabled="!isOwner")
      EInput(v-model="form.email" label="Email" :disabled="!isOwner")
      EInput(v-model="form.address" label="Адрес" :disabled="!isOwner")
    .panel-actions
      EButton(type="primary" :disabled="!isOwner || busy" @click="saveBusiness") Сохранить бизнес

  Card(type="alpha").panel
    h2.panel-title Бронирование
    .grid
      EInput(v-model="booking.minDurationMinutes" type="number" label="Мин. длительность, мин" :disabled="!isOwner")
      EInput(v-model="booking.maxDurationMinutes" type="number" label="Макс. длительность, мин" :disabled="!isOwner")
      ESelect(v-model="booking.slotStepMinutes" label="Шаг сетки" :options="slotOptions" :disabled="!isOwner")
    .grid
      EInput(v-model="booking.bufferMinutes" type="number" label="Буфер между бронями, мин" :disabled="!isOwner")
      EInput(v-model="booking.cancelBeforeHours" type="number" label="Отмена не позже, ч" :disabled="!isOwner")
    .switch-row
      Switch(v-model="booking.autoConfirm" :disabled="!isOwner")
      span Автоподтверждение заявок с публичной страницы
    .panel-actions
      EButton(type="primary" :disabled="!isOwner || busy" @click="saveBooking") Сохранить правила

  Card(type="alpha").panel
    .panel-head
      h2.panel-title Площадки
      EButton(size="sm" type="hollow" @click="openLocNew")
        Icon(name="mdi:plus")
        span Площадка
    .loc(v-for="l in locations" :key="l._id")
      .loc-main
        span.loc-name {{ l.name }}
        span.loc-address {{ l.address || 'Адрес не указан' }}
      EButton(size="sm" type="hollow" @click="openLocEdit(l)") Изменить
    p.dim(v-if="!locations.length") Площадок пока нет.

  DashboardFormDialog(
    v-model="locOpen"
    :title="locEditing ? 'Площадка' : 'Новая площадка'"
    :busy="locBusy"
    @confirm="saveLocation"
  )
    EInput(v-model="locForm.name" label="Название")
    EInput(v-model="locForm.address" label="Адрес")
    EInput(v-model="locForm.timezone" label="Таймзона" placeholder="Europe/Moscow")
</template>

<style lang="stylus" scoped>
.head
  grid-column 1/-1

.title
  margin 0
  font-size var(--type-2xl)
  font-weight 700

.sub
  margin 0.25rem 0 0
  font-size var(--type-sm)
  color var(--color-text-muted)

.panel
  grid-column 1/-1

.panel-head
  display flex
  align-items baseline
  justify-content space-between
  gap 1rem

.panel-title
  margin 0 0 0.75rem
  font-size var(--type-lg)

.grid
  display grid
  grid-template-columns repeat(auto-fit, minmax(12rem, 1fr))
  gap 0.75rem
  align-items end
  margin-bottom 0.75rem

.switch-row
  display flex
  align-items center
  gap 0.6rem
  font-size var(--type-sm)
  color var(--color-text-muted)
  margin-bottom 0.75rem

.panel-actions
  display flex
  gap 0.5rem

.loc
  display flex
  align-items center
  justify-content space-between
  gap 1rem
  padding 0.6rem 0
  border-top 1px solid var(--color-main-border)

.loc-main
  display flex
  flex-direction column

.loc-name
  font-weight 600

.loc-address
  font-size 0.8rem
  color var(--color-text-muted)

.dim
  margin 0
  color var(--color-text-muted)
</style>
