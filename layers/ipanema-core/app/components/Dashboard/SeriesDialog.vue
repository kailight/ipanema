<script setup lang="ts">
/**
 * Диалог регулярной серии (ТЗ 3.6.2): дни недели, время, длительность и период.
 * Сервер разворачивает серию в отдельные брони и возвращает список конфликтов
 * (занятые даты) — их показываем после создания.
 */
const props = withDefaults(defineProps<{
  modelValue: boolean
  halls: Array<{ id: string, name: string }>
}>(), {})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  saved: []
}>()

const { post } = useApi()
const { success, error, warning } = useToaster()

const busy = ref(false)
const conflicts = ref<Array<{ date: string, reason: string }>>([])

const form = reactive({
  hallId: '',
  name: 'Регулярное занятие',
  weekdays: [] as number[],
  timeFrom: '19:00',
  durationMinutes: 90,
  dateFrom: '',
  dateUntil: '',
  untilCount: '' as number | '',
  clientName: '',
  clientPhone: '',
  comment: '',
})

const hallOptions = computed(() => props.halls.map(h => ({ title: h.name, value: h.id })))
const durations = [60, 90, 120, 180].map(min => ({ title: durationLabel(min), value: min }))

watch(() => props.modelValue, (open) => {
  if (!open) return
  conflicts.value = []
  form.hallId = props.halls[0]?.id || ''
  form.weekdays = [1]
  form.dateFrom = ''
  form.dateUntil = ''
  form.untilCount = ''
})

const save = async () => {
  if (busy.value) return
  if (!form.hallId) return error('Выберите зал')
  if (!form.weekdays.length) return error('Выберите дни недели')
  if (!form.dateFrom) return error('Укажите дату начала')
  busy.value = true
  try {
    const data = await post<{ generated: number, conflicts: any[] }>('series/create', {
      hallId: form.hallId,
      name: form.name,
      weekdays: form.weekdays,
      timeFrom: form.timeFrom,
      durationMinutes: Number(form.durationMinutes) || 60,
      dateFrom: form.dateFrom,
      dateUntil: form.dateUntil || undefined,
      untilCount: form.untilCount || undefined,
      clientName: form.clientName,
      clientPhone: form.clientPhone,
      comment: form.comment,
    })
    success(`Создано броней: ${data?.generated ?? 0}`)
    conflicts.value = data?.conflicts || []
    if (conflicts.value.length) warning(`Пропущено дат: ${conflicts.value.length}`)
    emit('saved')
    if (!conflicts.value.length) emit('update:modelValue', false)
  } finally {
    busy.value = false
  }
}
</script>

<template lang="pug">
DashboardFormDialog(
  :model-value="props.modelValue"
  :title="'Новая серия'"
  :busy="busy"
  confirm-label="Создать серию"
  width="40rem"
  @update:model-value="emit('update:modelValue', $event)"
  @confirm="save"
)
  .grid
    EInput(v-model="form.name" label="Название" placeholder="Сальса по вторникам")
    ESelect(v-model="form.hallId" label="Зал" :options="hallOptions")
  .field
    DashboardWeekdayPicker(v-model="form.weekdays")
  .grid
    EInput(v-model="form.timeFrom" type="time" label="Начало")
    ESelect(v-model="form.durationMinutes" label="Длительность" :options="durations")
  .grid
    EInput(v-model="form.dateFrom" type="date" label="Период с")
    EInput(v-model="form.dateUntil" type="date" label="Период по")
    EInput(v-model="form.untilCount" type="number" label="Или N занятий" placeholder="Не задано")
  .grid
    EInput(v-model="form.clientName" label="Клиент")
    EInput(v-model="form.clientPhone" type="tel" label="Телефон клиента")
  ETextarea(v-model="form.comment" label="Комментарий" :rows="2")

  .conflicts(v-if="conflicts.length")
    .conflicts-title Пропущенные даты
    .conflict(v-for="c in conflicts" :key="c.date") {{ formatDate(c.date) }} — {{ c.reason }}
</template>

<style lang="stylus" scoped>
.grid
  display grid
  grid-template-columns repeat(auto-fit, minmax(9rem, 1fr))
  gap 0.75rem
  align-items end

.field
  display flex
  flex-direction column
  gap 0.35rem

.conflicts
  margin-top 0.5rem
  padding 0.6rem 0.8rem
  border-left 3px solid var(--color-warning)
  background-color unquote('color-mix(in oklab, var(--color-warning) 12%, transparent)')
  border-radius 0.4rem

.conflicts-title
  font-weight 600
  font-size var(--type-sm)

.conflict
  font-size 0.8rem
  color var(--color-text-muted)
</style>
