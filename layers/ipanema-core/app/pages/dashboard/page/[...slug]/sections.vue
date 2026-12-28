<script setup lang="ts">
import { CONTENT_SECTION_DEFINITIONS, contentSectionDefinition } from '#ipanema-core/shared/data/contentSections'

/**
 * Блоки одной публичной страницы бизнеса (ТЗ 3.6.1).
 *
 * Открывается из списка страниц по ссылке «Блоки». Набор полей каждого блока
 * задаёт реестр `shared/data/contentSections`, тот же, что использует сервер, —
 * редактор и API не расходятся. Порядок блоков задаёт `weight`, поэтому «выше» и
 * «ниже» сохраняются сразу через `content/sections/reorder`.
 */
definePageMeta({ layout: 'dashboard' })

const route = useRoute()
const { get, post } = useApi()
const { success } = useToaster()
const { pageTitle } = useDashboard()

const slug = computed(() => {
  const value = route.params.slug
  return Array.isArray(value) ? value.map(String).join('/') : String(value || '')
})

// Страницу и её блоки грузим в одном запросе: сначала список страниц, затем
// блоки найденной. Так серверная разметка приходит целиком и совпадает с
// гидратацией на клиенте.
const { data, refresh } = await useAsyncData(
  () => `ipn-page-sections:${slug.value}`,
  async () => {
    const pagesRes = await get<{ pages: any[] }>('content/pages/list')
    const page = (pagesRes?.pages || []).find((item: any) => item.slug === slug.value) || null
    const sectionsRes = page
      ? await get<{ sections: any[] }>('content/sections/list', { pageId: page._id })
      : { sections: [] }
    return { page, sections: sectionsRes?.sections || [] }
  },
  // `deep: true` обязателен: `useAsyncData` хранит данные в `shallowRef`, иначе
  // переключатель «включён» менял бы объект блока, но не перерисовывал карточку.
  { deep: true, default: () => ({ page: null as any, sections: [] as any[] }) },
)

const page = computed<any | null>(() => data.value?.page || null)
const sections = computed<any[]>(() => data.value?.sections || [])

onMounted(() => {
  pageTitle.value = page.value?.title ? page.value.title + ': блоки' : 'Блоки'
})

// --- Блоки --------------------------------------------------------------------
const addOpen = ref(false)
const sectionOpen = ref(false)
const editingSection = ref<any | null>(null)
const newSectionType = ref<string | null>(null)

const openAdd = () => { addOpen.value = true }
const startAdd = (type: string) => {
  addOpen.value = false
  editingSection.value = null
  newSectionType.value = type
  sectionOpen.value = true
}
const openEditSection = (section: any) => {
  editingSection.value = section
  newSectionType.value = null
  sectionOpen.value = true
}
const afterSectionSaved = () => refresh()

const setSectionEnabled = async (section: any, value: boolean) => {
  const previous = section.enabled
  section.enabled = value
  try {
    await post('content/sections/save', { _id: section._id, enabled: value })
  } catch {
    // тост показан слоем API — возвращаем состояние переключателя назад
    section.enabled = previous
  }
}

const moving = ref(false)
const moveSection = async (section: any, delta: number) => {
  if (moving.value) return
  const list = sections.value.slice()
  const index = list.findIndex(item => item._id === section._id)
  const target = index + delta
  if (index < 0 || target < 0 || target >= list.length) return
  const [item] = list.splice(index, 1)
  list.splice(target, 0, item)
  moving.value = true
  try {
    await post('content/sections/reorder', { pageId: page.value?._id, ids: list.map(s => s._id) })
    await refresh()
  } finally {
    moving.value = false
  }
}

const sectionToRemove = ref<any | null>(null)
const removeSectionBusy = ref(false)
const askRemoveSection = (section: any) => { sectionToRemove.value = section }
const removeSection = async () => {
  if (removeSectionBusy.value || !sectionToRemove.value) return
  removeSectionBusy.value = true
  try {
    await post('content/sections/delete', { _id: sectionToRemove.value._id })
    success('Блок удалён')
    sectionToRemove.value = null
    await refresh()
  } finally {
    removeSectionBusy.value = false
  }
}

const sectionTitle = (section: any) => contentSectionDefinition(section.type)?.title || section.type
const sectionIcon = (section: any) => contentSectionDefinition(section.type)?.icon || 'mdi:square-outline'
const sectionPreview = (section: any) => {
  const content = section.content || {}
  return content.title || content.subtitle || content.text || content.address || ''
}
</script>

<template lang="pug">
DashboardPage
  template(v-if="page")
    .head
      div
        NuxtLink.back(:to="'/dashboard/pages'")
          Icon(name="mdi:chevron-left")
          span Страницы
        h1.title {{ page.title }}: блоки
        p.sub Адрес страницы: /{{ page.slug }} — блоки выводятся в этом порядке
      .actions
        EButton(type="primary" @click="openAdd")
          Icon(name="mdi:plus")
          span Добавить блок

    .list(v-if="sections.length")
      Card.block(v-for="(section, index) in sections" :key="section._id" type="alpha" :class="{ off: !section.enabled }")
        .block-head
          Icon.block-icon(:name="sectionIcon(section)")
          .block-body
            .block-title {{ sectionTitle(section) }}
            .block-preview(v-if="sectionPreview(section)") {{ sectionPreview(section) }}
            .block-preview.dim(v-else) Блок пока пуст
        .block-controls
          .order
            button.icon-btn(type="button" title="Выше" :disabled="index === 0 || moving" @click="moveSection(section, -1)")
              Icon(name="mdi:chevron-up")
            button.icon-btn(type="button" title="Ниже" :disabled="index === sections.length - 1 || moving" @click="moveSection(section, 1)")
              Icon(name="mdi:chevron-down")
          Switch(:model-value="section.enabled" @update:model-value="(value) => setSectionEnabled(section, value)")
          EButton(size="sm" type="hollow" @click="openEditSection(section)") Изменить
          EButton(size="sm" type="danger" @click="askRemoveSection(section)") Удалить

    DashboardEmpty(
      v-else
      icon="mdi:view-dashboard-outline"
      title="Блоков пока нет"
      text="Добавьте обложку, «О нас», контакты, галерею или FAQ — они появятся на публичной странице."
    )
      EButton(type="primary" @click="openAdd") Добавить блок

  DashboardEmpty(
    v-else
    icon="mdi:file-document-outline"
    title="Страница не найдена"
    text="Возможно, страницу удалили или изменили её адрес."
  )
    EButton(type="primary" @click="navigateTo('/dashboard/pages')") К списку страниц

  //- Выбор типа блока
  Dialog(v-if="addOpen" title="Добавить блок" @close="addOpen = false")
    .types
      button.type(type="button" v-for="def in CONTENT_SECTION_DEFINITIONS" :key="def.type" @click="startAdd(def.type)")
        Icon.type-icon(:name="def.icon")
        .type-body
          .type-title {{ def.title }}
          .type-hint {{ def.hint }}
    template(#footer)
      EButton(type="cancel" @click="addOpen = false") Закрыть

  DashboardContentSectionDialog(
    v-model="sectionOpen"
    :section="editingSection"
    :type="newSectionType"
    :page-id="page?._id || ''"
    :weight="sections.length"
    @saved="afterSectionSaved"
  )

  DashboardFormDialog(
    :model-value="Boolean(sectionToRemove)"
    title="Удалить блок?"
    confirm-label="Удалить"
    danger
    :busy="removeSectionBusy"
    @update:model-value="(value) => { if (!value) sectionToRemove = null }"
    @confirm="removeSection"
  )
    p.dim(v-if="sectionToRemove") Блок «{{ sectionTitle(sectionToRemove) }}» будет удалён со страницы.
</template>

<style lang="stylus" scoped>
.head
  display flex
  flex-wrap wrap
  align-items flex-end
  justify-content space-between
  gap 1rem
  margin-bottom 1.5rem

.back
  display inline-flex
  align-items center
  gap 0.2rem
  margin-bottom 0.4rem
  color var(--color-text-muted)
  font-size var(--type-sm)
  text-decoration none
  &:hover
    color var(--color-main-text)

.title
  margin 0
  font-size var(--type-2xl)
  font-weight 700

.sub
  margin 0.25rem 0 0
  font-size var(--type-sm)
  color var(--color-text-muted)

.actions
  display flex
  gap 0.5rem

.list
  display flex
  flex-direction column
  gap 0.75rem

.block
  display flex
  flex-wrap wrap
  align-items center
  justify-content space-between
  gap 0.75rem

.block.off
  opacity 0.6

.block-head
  display flex
  align-items center
  gap 0.75rem
  min-width 0

.block-icon
  font-size 1.6rem
  color var(--color-main-text)

.block-title
  font-weight 600

.block-preview
  font-size var(--type-sm)
  color var(--color-text-muted)
  overflow hidden
  text-overflow ellipsis
  white-space nowrap
  max-width 32rem
  &.dim
    opacity 0.7

.block-controls
  display flex
  align-items center
  gap 0.6rem
  margin-left auto

.order
  display flex
  gap 0.15rem

.icon-btn
  display inline-flex
  align-items center
  justify-content center
  width 1.9rem
  height 1.9rem
  border 1px solid var(--color-main-border)
  border-radius var(--radius-sm, 0.4rem)
  background transparent
  color var(--color-text-muted)
  cursor pointer
  &:hover:not(:disabled)
    border-color var(--color-main-hover)
    color var(--color-text)
  &:disabled
    opacity 0.4
    cursor not-allowed

.types
  display flex
  flex-direction column
  gap 0.5rem

.type
  display flex
  align-items center
  gap 0.85rem
  width 100%
  padding 0.75rem 0.85rem
  text-align left
  border 1px solid var(--color-main-border)
  border-radius var(--radius-md, 0.6rem)
  background transparent
  color var(--color-text)
  cursor pointer
  &:hover
    border-color var(--color-main)
    background var(--color-main-focus)

.type-icon
  font-size 1.7rem
  color var(--color-main-text)
  flex-shrink 0

.type-title
  font-weight 600

.type-hint
  font-size var(--type-sm)
  color var(--color-text-muted)

.dim
  margin 0
  color var(--color-text-muted)
</style>
