<script setup lang="ts">
import {
  EMPTY_CONTENT_SECTION,
  contentSectionDefinition,
  type ContentFieldDefinition,
} from '#ipanema-core/shared/data/contentSections'

/**
 * Редактор блока публичной страницы (ТЗ 3.6.1).
 *
 * Поля рисуются по реестру блоков (`shared/data/contentSections`), который также
 * использует сервер для проверки и очистки содержимого. Поэтому набор полей
 * задаётся один раз, и редактор не может разойтись с тем, что принимает сервер.
 *
 * Диалог обслуживает и создание (`type` без `section`), и правку (`section`).
 * Правки копятся в локальной копии и уходят на сервер только при сохранении.
 */
const props = withDefaults(defineProps<{
  modelValue: boolean
  /** Редактируемый блок; `null` — создаём новый. */
  section?: any | null
  /** Тип нового блока (когда `section` пуст). */
  type?: string | null
  pageId?: string
  weight?: number
}>(), {
  section: null,
  type: null,
  pageId: '',
  weight: 0,
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  saved: []
}>()

const { post } = useApi()
const { success } = useToaster()

const busy = ref(false)

const activeType = computed(() => String(props.section?.type || props.type || ''))
const definition = computed(() => contentSectionDefinition(activeType.value as any))
const isNew = computed(() => !props.section)

const buildForm = () => {
  const source = props.section?.content || {}
  const base: Record<string, any> = { ...EMPTY_CONTENT_SECTION, ...source }
  base.images = Array.isArray(base.images) ? base.images.map((v: any) => String(v ?? '')) : []
  base.items = Array.isArray(base.items)
    ? base.items.map((v: any) => ({ question: String(v?.question ?? ''), answer: String(v?.answer ?? '') }))
    : []
  return base
}

const form = ref<Record<string, any>>(buildForm())

watch(() => props.modelValue, (open) => {
  if (open) form.value = buildForm()
})

const close = () => emit('update:modelValue', false)

const addRow = (field: ContentFieldDefinition) => {
  if (field.kind === 'pairs') form.value.items.push({ question: '', answer: '' })
  else form.value.images.push('')
}

const removeRow = (field: ContentFieldDefinition, index: number) => {
  if (field.kind === 'pairs') form.value.items.splice(index, 1)
  else form.value.images.splice(index, 1)
}

const save = async () => {
  if (busy.value || !definition.value) return
  busy.value = true
  try {
    await post('content/sections/save', {
      ...(props.section?._id ? { _id: props.section._id } : {}),
      pageId: props.pageId,
      type: activeType.value,
      enabled: props.section ? props.section.enabled !== false : true,
      weight: props.section?.weight ?? props.weight ?? 0,
      content: form.value,
    })
    success(isNew.value ? 'Блок добавлен' : 'Блок сохранён')
    emit('saved')
    close()
  } finally {
    busy.value = false
  }
}
</script>

<template lang="pug">
DashboardFormDialog(
  v-model="props.modelValue"
  :title="(isNew ? 'Новый блок: ' : 'Блок: ') + (definition?.title || '')"
  confirm-label="Сохранить"
  :busy="busy"
  width="38rem"
  @confirm="save"
)
  p.hint(v-if="definition") {{ definition.hint }}

  .fields
    template(v-for="field in (definition?.fields || [])" :key="field.key")
      //- Список строк (галерея)
      .list(v-if="field.kind === 'lines'")
        .list-head
          span.list-label {{ field.label }}
          EButton(size="sm" type="hollow" @click="addRow(field)")
            Icon(name="mdi:plus")
            span Добавить
        .row(v-for="(image, index) in form.images" :key="'img' + index")
          EInput(v-model="form.images[index]" :placeholder="field.placeholder || 'https://…'")
          EButton(size="sm" type="hollow" @click="removeRow(field, index)")
            Icon(name="mdi:close")
        p.empty(v-if="!form.images.length") Ссылок пока нет — нажмите «Добавить».

      //- Список пар «вопрос — ответ» (FAQ)
      .list(v-else-if="field.kind === 'pairs'")
        .list-head
          span.list-label {{ field.label }}
          EButton(size="sm" type="hollow" @click="addRow(field)")
            Icon(name="mdi:plus")
            span Добавить
        .pair(v-for="(item, index) in form.items" :key="'item' + index")
          EInput(v-model="form.items[index].question" placeholder="Вопрос")
          ETextarea(v-model="form.items[index].answer" :rows="2" placeholder="Ответ")
          EButton(size="sm" type="hollow" @click="removeRow(field, index)")
            Icon(name="mdi:close")
        p.empty(v-if="!form.items.length") Вопросов пока нет — нажмите «Добавить».

      //- Многострочный текст
      ETextarea(
        v-else-if="field.kind === 'textarea'"
        v-model="form[field.key]"
        :label="field.label"
        :hint="field.placeholder"
        :rows="4"
      )

      //- Обычное поле
      EInput(v-else v-model="form[field.key]" :label="field.label" :placeholder="field.placeholder")
</template>

<style lang="stylus" scoped>
.hint
  margin 0 0 1rem
  font-size var(--type-sm)
  color var(--color-text-muted)

.fields
  display flex
  flex-direction column
  gap 1rem

.list
  display flex
  flex-direction column
  gap 0.5rem

.list-head
  display flex
  align-items center
  justify-content space-between
  gap 0.5rem

.list-label
  font-weight 500
  font-size 0.85rem

.row
  display flex
  align-items flex-start
  gap 0.5rem
  :deep(.root)
    flex 1

.pair
  display grid
  grid-template-columns 1fr auto
  gap 0.5rem
  align-items start
  :deep(.root:first-child)
    grid-column 1/2
  :deep(.root:nth-child(2))
    grid-column 1/2
  :deep(button)
    grid-column 2/3
    grid-row 1/3
    align-self start

.empty
  margin 0
  font-size var(--type-sm)
  color var(--color-text-muted)
</style>
