<script setup lang="ts">
import dayjs from 'dayjs'

/**
 * Диалог брони: создание новой и перенос существующей.
 *
 * Время собирается из даты, времени начала и длительности в таймзоне бизнеса —
 * ровно так, как его потом проверит сервер (шаг сетки, рабочие часы).
 */
const props = withDefaults(defineProps<{
  modelValue: boolean
  halls: Array<{ id: string, name: string }>
  booking?: any | null
  defaultHallId?: string
  defaultDate?: string
}>(), {
  booking: null,
  defaultHallId: '',
  defaultDate: '',
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  saved: []
}>()

const { post } = useApi()
const { success, error } = useToaster()
const { business } = useBusiness()

const tz = computed(() => business.value?.timezone || 'Europe/Moscow')
const busy = ref(false)

const form = reactive({
  hallId: '',
  date: '',
  time: '10:00',
  durationMinutes: 60,
  clientName: '',
  clientPhone: '',
  comment: '',
  promoCode: '',
  status: 'confirmed',
  paymentStatus: 'unpaid',
})

const hallOptions = computed(() => props.halls.map(h => ({ title: h.name, value: h.id })))
const durations = [30, 60, 90, 120, 180, 240, 360, 480].map(min => ({ title: durationLabel(min), value: min }))
const statusOptions = [
  { title: 'Подтверждена', value: 'confirmed' },
  { title: 'Новая', value: 'new' },
]
const paymentOptions = [
  { title: 'Не оплачена', value: 'unpaid' },
  { title: 'Частично', value: 'partial' },
  { title: 'Оплачена', value: 'paid' },
]

watch(() => props.modelValue, (open) => {
  if (!open) return
  const b = props.booking
  form.hallId = b?.hallId || props.defaultHallId || props.halls[0]?.id || ''
  form.date = b ? dayjs(b.startsAt).tz(tz.value).format('YYYY-MM-DD') : (props.defaultDate || dayjs().tz(tz.value).format('YYYY-MM-DD'))
  form.time = b ? dayjs(b.startsAt).tz(tz.value).format('HH:mm') : '10:00'
  form.durationMinutes = b?.durationMinutes || 60
  form.clientName = b?.clientName || ''
  form.clientPhone = b?.clientPhone || ''
  form.comment = b?.comment || ''
  form.promoCode = b?.promoCode || ''
  form.status = b?.status === 'new' ? 'new' : 'confirmed'
  form.paymentStatus = b?.paymentStatus || 'unpaid'
})

const isoWindow = () => {
  const starts = dayjs.tz(`${form.date} ${form.time}`, 'YYYY-MM-DD HH:mm', tz.value)
  const ends = starts.add(Number(form.durationMinutes) || 60, 'minute')
  return { startsAt: starts.toISOString(), endsAt: ends.toISOString() }
}

const save = async () => {
  if (busy.value) return
  if (!form.hallId) return error('Выберите зал')
  busy.value = true
  try {
    const { startsAt, endsAt } = isoWindow()
    if (props.booking?._id) {
      await post('bookings/move', { id: props.booking._id, startsAt, endsAt })
      success('Бронь перенесена')
    } else {
      await post('bookings/create', {
        hallId: form.hallId,
        startsAt,
        endsAt,
        clientName: form.clientName,
        clientPhone: form.clientPhone,
        comment: form.comment,
        promoCode: form.promoCode || undefined,
        status: form.status,
        paymentStatus: form.paymentStatus,
      })
      success('Бронь создана')
    }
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
  :title="props.booking ? 'Перенос брони' : 'Новая бронь'"
  :busy="busy"
  :confirm-label="props.booking ? 'Перенести' : 'Создать'"
  width="38rem"
  @update:model-value="emit('update:modelValue', $event)"
  @confirm="save"
)
  ESelect(v-model="form.hallId" label="Зал" :options="hallOptions")
  .grid
    EInput(v-model="form.date" type="date" label="Дата")
    EInput(v-model="form.time" type="time" label="Начало")
    ESelect(v-model="form.durationMinutes" label="Длительность" :options="durations")
  .grid
    EInput(v-model="form.clientName" label="Имя клиента")
    EInput(v-model="form.clientPhone" type="tel" label="Телефон")
  template(v-if="!props.booking")
    .grid
      ESelect(v-model="form.status" label="Статус" :options="statusOptions")
      ESelect(v-model="form.paymentStatus" label="Оплата" :options="paymentOptions")
    EInput(v-model="form.promoCode" label="Промокод" placeholder="Необязательно")
  ETextarea(v-model="form.comment" label="Комментарий" :rows="3")
</template>

<style lang="stylus" scoped>
.grid
  display grid
  grid-template-columns repeat(auto-fit, minmax(9rem, 1fr))
  gap 0.75rem
  align-items end
</style>
