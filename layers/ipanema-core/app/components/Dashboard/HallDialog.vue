<script setup lang="ts">
/**
 * Диалог зала: название, площадка, вместимость, шаг сетки, онлайн-доступ и
 * рабочие часы по дням. Пустое поле шага означает «шаг бизнеса по умолчанию».
 */
const props = withDefaults(defineProps<{
  modelValue: boolean
  hall?: any | null
  locations: Array<{ _id: string, name: string }>
}>(), {
  hall: null,
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  saved: []
}>()

const { post } = useApi()
const { success, error } = useToaster()

const busy = ref(false)

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0]

type DayHours = { weekday: number, enabled: boolean, from: string, to: string }

const form = reactive({
  name: '',
  locationId: '',
  capacity: 20,
  areaM2: 60,
  description: '',
  color: '#ff783c',
  slotStepMinutes: '' as number | '',
  onlineBooking: true,
  status: 'active',
  hours: [] as DayHours[],
})

const defaultHours = (): DayHours[] => DAY_ORDER.map(weekday => ({
  weekday, enabled: true, from: '09:00', to: '22:00',
}))

const locationOptions = computed(() => [
  { title: 'Без площадки', value: '' },
  ...props.locations.map(l => ({ title: l.name, value: l._id })),
])
const stepOptions = [
  { title: 'По умолчанию', value: '' },
  { title: '15 минут', value: 15 },
  { title: '30 минут', value: 30 },
  { title: '60 минут', value: 60 },
]
const statusOptions = [
  { title: 'Активен', value: 'active' },
  { title: 'Архив', value: 'archived' },
]

watch(() => props.modelValue, (open) => {
  if (!open) return
  const h = props.hall
  form.name = h?.name || ''
  form.locationId = h?.locationId || props.locations[0]?._id || ''
  form.capacity = h?.capacity ?? 20
  form.areaM2 = h?.areaM2 ?? 60
  form.description = h?.description || ''
  form.color = h?.color || '#ff783c'
  form.slotStepMinutes = h?.slotStepMinutes ?? ''
  form.onlineBooking = h ? Boolean(h.onlineBooking) : true
  form.status = h?.status === 'archived' ? 'archived' : 'active'
  const map = new Map((h?.workingHours || []).map((w: any) => [Number(w.weekday), w]))
  form.hours = DAY_ORDER.map(weekday => {
    const w = map.get(weekday)
    return {
      weekday,
      enabled: Boolean(w),
      from: w?.from || '09:00',
      to: w?.to || '22:00',
    } as DayHours
  })
})

const save = async () => {
  if (busy.value) return
  if (!form.name || form.name.trim().length < 2) return error('Укажите название зала')
  const workingHours = form.hours
    .filter(h => h.enabled)
    .map(h => ({ weekday: h.weekday, from: h.from.slice(0, 5), to: h.to.slice(0, 5) }))
  if (!workingHours.length) return error('Задайте рабочие часы хотя бы на один день')

  busy.value = true
  try {
    await post('halls/save', {
      id: props.hall?._id,
      name: form.name,
      locationId: form.locationId || undefined,
      capacity: form.capacity,
      areaM2: form.areaM2,
      description: form.description,
      color: form.color,
      slotStepMinutes: form.slotStepMinutes || undefined,
      onlineBooking: form.onlineBooking,
      status: form.status,
      workingHours,
    })
    success(props.hall ? 'Зал сохранён' : 'Зал создан')
    emit('saved')
    emit('update:modelValue', false)
  } finally {
    busy.value = false
  }
}
</script>

<template lang="pug">
DashboardFormDialog(
  :model-value="props.modelValue"
  :title="props.hall ? 'Зал' : 'Новый зал'"
  :busy="busy"
  width="40rem"
  @update:model-value="emit('update:modelValue', $event)"
  @confirm="save"
)
  EInput(v-model="form.name" label="Название" placeholder="Большой зал")
  .grid
    ESelect(v-model="form.locationId" label="Площадка" :options="locationOptions")
    EInput(v-model="form.capacity" type="number" label="Вместимость, чел." min="0")
    EInput(v-model="form.areaM2" type="number" label="Площадь, м²" min="0")
  .grid
    ESelect(v-model="form.slotStepMinutes" label="Шаг сетки" :options="stepOptions")
    ESelect(v-model="form.status" label="Статус" :options="statusOptions")
    EInput(v-model="form.color" type="color" label="Цвет")
  ETextarea(v-model="form.description" label="Описание" :rows="2")
  .switch-row
    Switch(v-model="form.onlineBooking") Онлайн-бронирование
  .hours
    .hours-title Рабочие часы
    .hour-row(v-for="day in form.hours" :key="day.weekday")
      Checkbox(v-model="day.enabled") {{ IPN_WEEKDAYS[day.weekday] }}
      input.time(type="time" v-model="day.from" :disabled="!day.enabled")
      span.dash —
      input.time(type="time" v-model="day.to" :disabled="!day.enabled")
</template>

<style lang="stylus" scoped>
.grid
  display grid
  grid-template-columns repeat(auto-fit, minmax(9rem, 1fr))
  gap 0.75rem
  align-items end

.switch-row
  display flex
  align-items center
  gap 0.5rem
  font-size var(--type-sm)

.hours
  margin-top 0.5rem
  display flex
  flex-direction column
  gap 0.35rem

.hours-title
  font-weight 600
  font-size var(--type-sm)

.hour-row
  display flex
  align-items center
  gap 0.6rem

.time
  width 7rem
  padding 0.3rem 0.4rem
  border 1px solid var(--color-main-border)
  border-radius 0.5rem
  background-color var(--color-surface)
  color var(--color-text)
  font-family var(--font-family-main)
  font-size 0.85rem
  &:disabled
    opacity 0.5

.dash
  color var(--color-text-muted)
</style>
