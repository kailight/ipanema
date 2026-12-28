<script setup lang="ts">
/** Диалог карточки клиента: телефон — ключ, плюс имя, заметка и теги. */
const props = withDefaults(defineProps<{
  modelValue: boolean
  client?: any | null
}>(), {
  client: null,
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  saved: []
}>()

const { post } = useApi()
const { success, error } = useToaster()

const busy = ref(false)

const form = reactive({
  phone: '',
  name: '',
  note: '',
  tags: '',
})

watch(() => props.modelValue, (open) => {
  if (!open) return
  const c = props.client
  form.phone = c?.phone || ''
  form.name = c?.name || ''
  form.note = c?.note || ''
  form.tags = (c?.tags || []).join(', ')
})

const save = async () => {
  if (busy.value) return
  if (!form.phone) return error('Укажите телефон')
  busy.value = true
  try {
    await post('clients/save', {
      id: props.client?._id,
      phone: form.phone,
      name: form.name,
      note: form.note,
      tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
    })
    success('Клиент сохранён')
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
  :title="props.client ? 'Клиент' : 'Новый клиент'"
  :busy="busy"
  @update:model-value="emit('update:modelValue', $event)"
  @confirm="save"
)
  EInput(v-model="form.phone" type="tel" label="Телефон" placeholder="+7 999 000-00-00")
  EInput(v-model="form.name" label="Имя")
  ETextarea(v-model="form.note" label="Заметка" :rows="3")
  EInput(v-model="form.tags" label="Теги" placeholder="постоянный, vip")
</template>
