<script setup lang="ts">
/** Диалог промокода: процент или фиксированная скидка, срок и лимит. */
const props = withDefaults(defineProps<{
  modelValue: boolean
  promo?: any | null
}>(), {
  promo: null,
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  saved: []
}>()

const { post } = useApi()
const { success, error } = useToaster()

const busy = ref(false)

const form = reactive({
  code: '',
  kind: 'percent',
  value: 10,
  minDurationMinutes: '' as number | '',
  maxDiscount: '' as number | '',
  validFrom: '',
  validUntil: '',
  maxUses: '' as number | '',
  status: 'active',
})

const kindOptions = [
  { title: 'Процент', value: 'percent' },
  { title: 'Фиксированная сумма', value: 'fixed' },
]
const statusOptions = [
  { title: 'Активен', value: 'active' },
  { title: 'Выключен', value: 'disabled' },
]

watch(() => props.modelValue, (open) => {
  if (!open) return
  const p = props.promo
  form.code = p?.code || ''
  form.kind = p?.kind || 'percent'
  form.value = p?.value ?? 10
  form.minDurationMinutes = p?.minDurationMinutes ?? ''
  form.maxDiscount = p?.maxDiscount ?? ''
  form.validFrom = p?.validFrom ? String(p.validFrom).slice(0, 10) : ''
  form.validUntil = p?.validUntil ? String(p.validUntil).slice(0, 10) : ''
  form.maxUses = p?.maxUses ?? ''
  form.status = p?.status || 'active'
})

const save = async () => {
  if (busy.value) return
  if (!form.code || form.code.trim().length < 3) return error('Код не короче трёх символов')
  if (!(Number(form.value) > 0)) return error('Укажите размер скидки')
  busy.value = true
  try {
    await post('promos/save', {
      id: props.promo?._id,
      code: form.code,
      kind: form.kind,
      value: Number(form.value),
      minDurationMinutes: form.minDurationMinutes || undefined,
      maxDiscount: form.maxDiscount || undefined,
      validFrom: form.validFrom || undefined,
      validUntil: form.validUntil || undefined,
      maxUses: form.maxUses || undefined,
      status: form.status,
    })
    success('Промокод сохранён')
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
  :title="props.promo ? 'Промокод' : 'Новый промокод'"
  :busy="busy"
  width="38rem"
  @update:model-value="emit('update:modelValue', $event)"
  @confirm="save"
)
  .grid
    EInput(v-model="form.code" label="Код" placeholder="DANCE10")
    ESelect(v-model="form.kind" label="Тип" :options="kindOptions")
    EInput(v-model="form.value" type="number" label="Размер" :hint="form.kind === 'percent' ? 'Процент, 1–100' : 'Сумма, ₽'")
  .grid
    EInput(v-model="form.minDurationMinutes" type="number" label="Мин. длительность, мин" placeholder="Не задано")
    EInput(v-model="form.maxDiscount" type="number" label="Макс. скидка, ₽" placeholder="Не задано")
    EInput(v-model="form.maxUses" type="number" label="Лимит применений" placeholder="Без лимита")
  .grid
    EInput(v-model="form.validFrom" type="date" label="Действует с")
    EInput(v-model="form.validUntil" type="date" label="Действует по")
    ESelect(v-model="form.status" label="Статус" :options="statusOptions")
</template>

<style lang="stylus" scoped>
.grid
  display grid
  grid-template-columns repeat(auto-fit, minmax(9rem, 1fr))
  gap 0.75rem
  align-items end
</style>
