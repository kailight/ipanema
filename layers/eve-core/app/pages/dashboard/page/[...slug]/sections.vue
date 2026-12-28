<script setup lang="ts">
import type { Section } from '#eve-core/shared/types'
import { useSortable } from '@vueuse/integrations/useSortable'

const route = useRoute()
const { _ } = useApp()
const { language, isDeveloper } = useUser()
const { pages, pagesStore } = usePages()
const { enabled: galleryEnabled } = await useEveModule('eve-gallery')
const { enabled: faqEnabled } = await useEveModule('eve-faq')
const sectionsStore = SectionsStore()
const { data: sections } = storeToRefs(sectionsStore)
const { get, post } = useApi()
const { pageTitle } = useDashboard()

const labels = {
  sections: { en: 'Sections', es: 'Secciones' },
  update: { en: 'Update', es: 'Actualizar' },
  saveStatus: { en: 'Save status', es: 'Guardar estado' },
  saved: { en: 'Saved', es: 'Guardado' },
  orderSaved: { en: 'Order saved', es: 'Orden guardado' },
  readOnly: { en: 'Read-only', es: 'Solo lectura' },
  dragHint: { en: 'Drag to reorder', es: 'Arrastra para reordenar' },
  empty: { en: 'This page has no sections yet.', es: 'Esta pagina todavia no tiene secciones.' },
  notFound: { en: 'Page not found.', es: 'Pagina no encontrada.' },
  delete: { en: 'Delete', es: 'Eliminar' },
  deleteTitle: { en: 'Delete section', es: 'Eliminar seccion' },
  deleteConfirm: { en: 'This section will be removed from the page and cannot be restored:', es: 'Esta seccion se eliminara de la pagina y no se podra recuperar:' },
  cancel: { en: 'Cancel', es: 'Cancelar' },
}

const saved = ref<Record<string, boolean>>({})
const orderSaved = ref(false)
const sectionsWrapper = ref<HTMLElement | null>(null)
const sortableSections = ref<Section[]>([])
const expandedSections = ref<Record<string, boolean>>({})

const slug = computed(() => {
  const value = route.params.slug
  return Array.isArray(value) ? value.map(String).join('/') : String(value || '')
})

const page = computed(() => pages.value.find((item: any) => String(item.slug) === slug.value) || null)

const pageSections = computed<Section[]>(() => {
  const currentPage = page.value as any
  if (!currentPage) return []
  return sections.value
    .filter((section: any) => String(section.Page) === String(currentPage._id))
    .slice()
    .sort((a: any, b: any) => Number(a.weight || 0) - Number(b.weight || 0)) as Section[]
})

watch(pageSections, (items) => { sortableSections.value = [...items] }, { immediate: true })

const isGalleryField = (translation: any) => String(translation?.type || '').startsWith('gallery:')
const galleryPickers = ref<Record<string, boolean>>({})

// A section may declare data-driven option controls. The layer that owns the
// control provides a component; eve-core resolves it by name so modules and
// app layers stay independent.
const resolveSectionOption = (name: string) => {
  if (!name) return null
  const component = resolveComponent(name)
  return typeof component === 'string' ? null : component
}

// Optional module-owned controls are resolved only when their module is enabled,
// so eve-core keeps working without eve-gallery or eve-faq installed.
const sectionGalleryField = computed(() => galleryEnabled.value ? resolveComponent('EveSectionGalleryField') : null)
const faqSectionOptions = computed(() => faqEnabled.value ? resolveComponent('EveSectionOptions') : null)

const isFaqSection = (section: any) => ['faq', 'faq-teaser'].includes(String(section?.id || ''))

const sectionKey = (section: any) => String(section._id || section.id)
const isExpanded = (section: any) => Boolean(expandedSections.value[sectionKey(section)])
const toggleExpanded = (section: any) => { const k = sectionKey(section); expandedSections.value[k] = !expandedSections.value[k] }

onMounted(() => {
  watchEffect(() => {
    const title = page.value?.title ? _(page.value.title as any) : ''
    pageTitle.value = title ? title + ': ' + _(labels.sections) : _(labels.sections)
  })
})

const saveSection = async (section: any) => {
  if (!section._id) return
  const payload = section.readOnly ? { _id: section._id, enabled: section.enabled } : section
  await post('dashboard/section/update', { section: payload })
  sectionsStore.updateOne(section)
  saved.value[sectionKey(section)] = true
  setTimeout(() => { saved.value[sectionKey(section)] = false }, 1500)
}

const deletingSection = ref<any>(null)
const deleteBusy = ref(false)

const deleteDialogOpen = computed({
  get: () => Boolean(deletingSection.value),
  set: (value: boolean) => {
    if (!value) {
      deletingSection.value = null
    }
  },
})

const deleteMessage = computed(() => {
  const section = deletingSection.value
  if (!section) {
    return ''
  }

  return _(labels.deleteConfirm) + ' ' + _(section.title)
})

const askDeleteSection = (section: any) => {
  deletingSection.value = section
}

const confirmDeleteSection = async () => {
  const section = deletingSection.value
  if (!section?._id || deleteBusy.value) {
    return
  }

  deleteBusy.value = true

  try {
    await post('dashboard/section/delete', { _id: section._id })
    sectionsStore.deleteOne(section)
    deletingSection.value = null
  } finally {
    deleteBusy.value = false
  }
}

const saveSectionOrder = async (items: Section[]) => {
  const updates = items.map((section: any, index) => ({ _id: section._id, weight: index + 1 })).filter((i: any) => Boolean(i._id))
  if (!updates.length) return
  await post('dashboard/section/reorder', { sections: updates })
  sectionsStore.updateMany(items as any)
  orderSaved.value = true
  setTimeout(() => { orderSaved.value = false }, 1500)
}

useSortable<Section>(sectionsWrapper, sortableSections, {
  handle: '.drag-handle',
  animation: 150,
  watchElement: true,
  onUpdate: async (event: any) => {
    const oldIndex = Number(event.oldIndex)
    const newIndex = Number(event.newIndex)
    if (!Number.isInteger(oldIndex) || !Number.isInteger(newIndex) || oldIndex === newIndex) return
    const reordered = [...sortableSections.value]
    const [moved] = reordered.splice(oldIndex, 1)
    if (!moved) return
    reordered.splice(newIndex, 0, moved)
    reordered.forEach((section: any, index) => { section.weight = index + 1 })
    sortableSections.value = reordered
    await saveSectionOrder(reordered)
  },
})

// ensure pages/sections loaded
onMounted(async () => {
  if (!pages.value.length) {
    const data = await get<{ pages: any[] }>('pages/all')
    pagesStore.setAll(data?.pages || [])
  }
})
</script>

<template lang="pug">
DashboardPage.page
  p.not-found(v-if="!page") {{ _(labels.notFound) }}
  .page-editor(v-if="page")
    DashboardCardPage(:page="page" start-expanded)
  p.not-found(v-if="page && !pageSections.length") {{ _(labels.empty) }}
  .sections(v-if="pageSections.length" ref="sectionsWrapper")
    Card.section-item(
      v-for="section in sortableSections"
      :key="section._id || section.id"
      type="alpha list-item"
    )
      .section-header
        .section-heading(@click="toggleExpanded(section)")
          Icon.chevron(name="mdi:chevron-right" :class="{ open: isExpanded(section) }")
          h3 {{ _(section.title) }}
          span.read-only-badge(v-if="section.readOnly") {{ _(labels.readOnly) }}
        .card-tools
          .status-toggle
            Switch(size="sm" v-model="section.enabled")
          .drag-handle(:title="_(labels.dragHint)")
            Icon(name="mdi:drag-horizontal-variant")
      .section-body(v-show="isExpanded(section)")
        .grid
          template(v-for="translation of (section.translations || [])" :key="translation.id")
            div.label
              | {{ _(translation.title) }}
              span(v-if="isDeveloper") &nbsp;[{{ translation.id }}]
            EInput(
              v-if="translation.type === 'text'"
              v-model="translation.t[language.id]"
              :disabled="section.readOnly"
            )
            ETextarea(
              v-else-if="translation.type === 'textarea' || (translation.type === 'editor' && section.readOnly)"
              v-model="translation.t[language.id]"
              :disabled="section.readOnly"
            )
            EEditor(
              v-else-if="translation.type === 'editor'"
              v-model="translation.t[language.id]"
            )
            component(
              v-else-if="isGalleryField(translation)"
              :is="sectionGalleryField"
              :translation="translation"
              :readonly="section.readOnly"
              :open="Boolean(galleryPickers[sectionKey(section) + ':' + translation.id])"
              @update:open="value => galleryPickers[sectionKey(section) + ':' + translation.id] = value"
            )
            div(v-else) {{ translation.type }}
          template(v-for="option of (section.options || [])" :key="'option-' + option.id")
            div.label {{ _(option.title) }}
            div
              component(
                v-if="option.component && resolveSectionOption(option.component)"
                :is="resolveSectionOption(option.component)"
                :option="option"
                :section="section"
                :readonly="section.readOnly"
              )
              div(v-else) {{ option.type }}
          component(
            v-if="isFaqSection(section)"
            :is="faqSectionOptions"
            :section="section"
          )
        .actions
          EButton.delete(size="sm" type="danger" @click="askDeleteSection(section)") {{ _(labels.delete) }}
          span.saved(v-if="saved[sectionKey(section)]") {{ _(labels.saved) }}
          span.saved(v-if="orderSaved") {{ _(labels.orderSaved) }}
          EButton(size="sm" type="success" @click="saveSection(section)") {{ section.readOnly ? _(labels.saveStatus) : _(labels.update) }}

  ConfirmDialog(
    v-model="deleteDialogOpen"
    :title="_(labels.deleteTitle)"
    :message="deleteMessage"
    :cancel-label="_(labels.cancel)"
    :confirm-label="_(labels.delete)"
    :busy="deleteBusy"
    @confirm="confirmDeleteSection"
  )
</template>

<style lang="stylus" scoped>
.page
  padding-bottom 6rem

.page-editor
  position sticky
  top 4rem
  z-index 5
  padding-bottom 0.75rem
  background-color var(--color-surface-muted)

.sections
  display grid
  grid-template-columns 1fr
  gap 1rem

.section-item
  position relative

.section-header
  display flex
  align-items center
  justify-content space-between
  gap 1rem

.card-tools
  display flex
  align-items center
  justify-content flex-end
  gap 1rem
  flex-shrink 0

.status-toggle
  display flex
  align-items center

.drag-handle
  padding 0.25rem 0.5rem
  color var(--color-soft, #888)
  font-size 1.25rem
  line-height 1
  cursor grab
  user-select none
  &:active
    cursor grabbing

.section-heading
  display flex
  align-items center
  gap 0.75rem
  cursor pointer
  min-width 0
  h3
    margin 0
    font-size 0.9375rem
  .chevron
    font-size 1.25rem
    transition transform 0.25s
    &.open
      transform rotate(90deg)

.read-only-badge
  padding 0.15rem 0.5rem
  border 1px solid #d81b8a
  border-radius 1rem
  font-size 0.75rem
  color #d81b8a

.section-body
  margin-top 1rem

.grid
  display grid
  grid-template-columns 1fr 3fr
  grid-template-rows auto
  grid-row-gap 0.5rem

.label
  display flex
  align-items center

.actions
  display flex
  justify-content flex-end
  align-items center
  gap 1rem
  padding-top 1.5rem

.saved
  font-size 0.8rem
  color var(--color-success, #6c6)

.delete
  margin-right auto

.not-found
  color var(--color-soft, #888)
</style>
