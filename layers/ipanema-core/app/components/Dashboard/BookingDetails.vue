<script setup lang="ts">
/**
 * Карточка брони: детали, смена статуса и оплаты, перенос.
 *
 * Переходы статуса ограничены сервером (`ALLOWED_STATUS_TRANSITIONS`), поэтому
 * кнопки показывают только осмысленные варианты и опираются на ответ сервера.
 */
const props = withDefaults(defineProps<{
  modelValue: boolean
  booking?: any | null
  halls?: Array<{ id: string, name: string }>
}>(), {
  booking: null,
  halls: () => [],
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  changed: []
}>()

const { post } = useApi()
const { success, error } = useToaster()
const { business } = useBusiness()

const tz = computed(() => business.value?.timezone || 'Europe/Moscow')
const busy = ref(false)
const paidAmount = ref(0)
const moveOpen = ref(false)

watch(() => props.modelValue, (open) => {
  if (!open) return
  paidAmount.value = Number(props.booking?.total || 0)
})

const changeStatus = async (status: string) => {
  if (busy.value || !props.booking?._id) return
  busy.value = true
  try {
    await post('bookings/status', { id: props.booking._id, status })
    success('Статус обновлён')
    emit('changed')
    emit('update:modelValue', false)
  } finally {
    busy.value = false
  }
}

const changePayment = async (paymentStatus: string) => {
  if (busy.value || !props.booking?._id) return
  busy.value = true
  try {
    await post('bookings/payment', {
      id: props.booking._id,
      paymentStatus,
      paidAmount: Number(paidAmount.value) || 0,
    })
    success('Оплата обновлена')
    emit('changed')
    emit('update:modelValue', false)
  } finally {
    busy.value = false
  }
}

const terminal = computed(() => ['cancelled', 'completed', 'no_show'].includes(props.booking?.status))
</script>

<template lang="pug">
DashboardFormDialog(
  :model-value="props.modelValue"
  title="Бронь"
  confirm-label="Закрыть"
  width="36rem"
  :busy="busy"
  @update:model-value="emit('update:modelValue', $event)"
  @confirm="emit('update:modelValue', false)"
)
  template(v-if="props.booking")
    .tags
      DashboardStatusTag(:text="bookingStatusLabel(props.booking.status)" :tone="bookingStatusTone(props.booking.status)")
      DashboardStatusTag(:text="paymentStatusLabel(props.booking.paymentStatus)" :tone="paymentStatusTone(props.booking.paymentStatus)")
      DashboardStatusTag(v-if="props.booking.source" :text="props.booking.source" tone="muted")

    dl.facts
      .fact
        dt Зал
        dd {{ props.booking.hallName || '—' }}
      .fact
        dt Время
        dd {{ formatRange(props.booking.startsAt, props.booking.endsAt, tz) }}
      .fact
        dt Длительность
        dd {{ durationLabel(props.booking.durationMinutes) }}
      .fact
        dt Клиент
        dd {{ props.booking.clientName || '—' }}
      .fact
        dt Телефон
        dd {{ props.booking.clientPhone || '—' }}
      .fact
        dt Стоимость
        dd {{ formatMoney(props.booking.total, props.booking.currency) }}
      .fact(v-if="props.booking.promoCode")
        dt Промокод
        dd {{ props.booking.promoCode }} (−{{ formatMoney(props.booking.discount, props.booking.currency) }})
      .fact(v-if="props.booking.comment")
        dt Комментарий
        dd {{ props.booking.comment }}

    .section
      .section-title Статус
      .buttons(v-if="!terminal")
        EButton(type="success" :disabled="busy" @click="changeStatus('confirmed')") Подтвердить
        EButton(type="hollow" :disabled="busy" @click="changeStatus('completed')") Завершить
        EButton(type="warning" :disabled="busy" @click="changeStatus('no_show')") Неявка
        EButton(type="danger" :disabled="busy" @click="changeStatus('cancelled')") Отменить
      p.dim(v-else) Бронь в завершённом состоянии — статус не меняется.

    .section
      .section-title Оплата
      EInput(v-model="paidAmount" type="number" label="Внесено, ₽")
      .buttons
        EButton(type="hollow" :disabled="busy" @click="changePayment('unpaid')") Не оплачена
        EButton(type="primary" :disabled="busy" @click="changePayment('partial')") Частично
        EButton(type="success" :disabled="busy" @click="changePayment('paid')") Оплачена
        EButton(type="danger" :disabled="busy" @click="changePayment('refunded')") Возврат

    .section
      EButton(type="hollow" :disabled="busy" @click="moveOpen = true")
        Icon(name="mdi:calendar-edit")
        span Перенести

  DashboardBookingDialog(
    v-model="moveOpen"
    :halls="props.halls"
    :booking="props.booking"
    @saved="emit('changed')"
  )
</template>

<style lang="stylus" scoped>
.tags
  display flex
  flex-wrap wrap
  gap 0.4rem

.facts
  display grid
  grid-template-columns 1fr 1fr
  gap 0.4rem 1rem
  margin 1rem 0 0
  .fact
    display flex
    flex-direction column
  dt
    font-size 0.75rem
    color var(--color-text-muted)
  dd
    margin 0
    font-size var(--type-sm)
    font-weight 500

.section
  margin-top 1.25rem
  display flex
  flex-direction column
  gap 0.5rem

.section-title
  font-weight 600
  font-size var(--type-sm)

.buttons
  display flex
  flex-wrap wrap
  gap 0.5rem

.dim
  margin 0
  font-size 0.8rem
  color var(--color-text-muted)
</style>
