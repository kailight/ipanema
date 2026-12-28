<script setup lang="ts">
/**
 * Диалог тарифного правила: цена часа внутри окна `timeFrom`–`timeTo` для
 * выбранных дней недели. Пустой список дней или пустой зал означает
 * «все дни» / «все залы».
 */
const props = withDefaults(defineProps<{
  modelValue: boolean
  tariff?: any | null
  halls: Array<{ id: string, name: string }>
}>(), {
  tariff: null,
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  saved: []
}>()

const { post } = useApi()
const { success, error } = useToaster()

const busy = ref(false)

const form = reactive({
  name: '',
  hallId: '',
  priority: 0,
  daysOfWeek: [] as number[],
  timeFrom: '09:00',
  timeTo: '22:00',
  pricePerHour: 1500,
  minDurationMinutes: '' as number | '',
  validFrom: '',
  validTo: '',
})

const hallOptions = computed(() => [
  { title: 'Все залы', value: '' },
  ...props.halls.map(h => ({ title: h.name, value: h.id })),
])

watch(() => props.modelValue, (open) => {
  if (!open) return
  const t = props.tariff
  form.name = t?.name || ''
  form.hallId = t?.hallId || ''
  form.priority = t?.priority ?? 0
  form.daysOfWeek = (t?.daysOfWeek || []).map(Number)
  form.timeFrom = t?.timeFrom || '09:00'
  form.timeTo = t?.timeTo || '22:00'
  form.pricePerHour = t?.pricePerHour ?? 1500
  form.minDurationMinutes = t?.minDurationMinutes ?? ''
  form.validFrom = t?.validFrom || ''
  form.validTo = t?.validTo || ''
})

const save = async () => {
  if (busy.value) return
  if (!form.name || form.name.trim().length < 2) return error('Укажите название тарифа')
  if (!(Number(form.pricePerHour) >= 0)) return error('Укажите цену часа')
  busy.value = true
  try {
    await post('tariffs/save', {
      id: props.tariff?._id,
      name: form.name,
      hallId: form.hallId || undefined,
      priority: Number(form.priority) || 0,
      daysOfWeek: form.daysOfWeek,
      timeFrom: form.timeFrom,
      timeTo: form.timeTo,
      pricePerHour: Number(form.pricePerHour),
      minDurationMinutes: form.minDurationMinutes || undefined,
      validFrom: form.validFrom || undefined,
      validTo: form.validTo || undefined,
    })
    success(props.tariff ? 'Тариф сохранён' : 'Тариф создан')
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
  :title="props.tariff ? 'Тариф' : 'Новое правило'"
  :busy="busy"
  width="40rem"
  @update:model-value="emit('update:modelValue', $event)"
  @confirm="save"
)
  .grid
    EInput(v-model="form.name" label="Название" placeholder="Вечер будни")
    ESelect(v-model="form.hallId" label="Зал" :options="hallOptions")
  .grid
    EInput(v-model="form.timeFrom" type="time" label="С")
    EInput(v-model="form.timeTo" type="time" label="По")
    EInput(v-model="form.pricePerHour" type="number" label="Цена часа, ₽")
  .grid
    EInput(v-model="form.priority" type="number" label="Приоритет" hint="Больше — важнее")
    EInput(v-model="form.minDurationMinutes" type="number" label="Мин. длительность, мин" placeholder="Не задано")
  .field
    DashboardWeekdayPicker(v-model="form.daysOfWeek")
    .hint Все дни, если ничего не выбрано
  .grid
    EInput(v-model="form.validFrom" type="date" label="Действует с")
    EInput(v-model="form.validTo" type="date" label="Действует по")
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

.hint
  font-size 0.75rem
  color var(--color-text-muted)
</style>
