<script setup lang="ts">
import type { Page } from '#eve-core/shared/types'

const props = defineProps<{
  page: Page
  startExpanded?: boolean
  module?: {
    id: string
    icon?: string
    editLink: string
    editLabel: { en: string, es: string }
  }
}>()

const { get, post } = useApi()
const { pagesStore } = usePages()
const { _ } = useApp()
const { success } = useToaster()
const { language } = useUser()
const baseUrl = useBaseUrl()
const sectionsStore = SectionsStore()
const { data: sections } = storeToRefs(sectionsStore)

const labels = {
  enabled: { en: 'Enabled', es: 'Activo' },
  title: { en: 'Title', es: 'Titulo' },
  slug: { en: 'Slug', es: 'Ruta' },
  sections: { en: 'Sections', es: 'Secciones' },
  editSections: { en: 'Edit sections', es: 'Editar secciones' },
  accessible: { en: 'The page will be accessible at', es: 'La pagina estara disponible en' },
  delete: { en: 'Delete', es: 'Eliminar' },
  update: { en: 'Update', es: 'Actualizar' },
  deleted: { en: 'Page deleted', es: 'Pagina eliminada' },
  updated: { en: 'Page updated', es: 'Pagina actualizada' },
  homeNote: { en: 'This is the home page - what users see at the site root (/).', es: 'Esta es la pagina de inicio - lo que ven los usuarios en la raiz del sitio (/).' },
  modulePage: { en: 'Provided by a module', es: 'Proporcionado por un modulo' },
}

const expanded = ref(Boolean(props.startExpanded))
const toggleExpanded = () => { expanded.value = !expanded.value }
const chevronStyle = computed(() => ({ transform: expanded.value ? 'rotate(90deg)' : 'rotate(0deg)' }))
const isHome = computed(() => props.page.slug === 'index')
const isModulePage = computed(() => !!props.module)
const moduleInfo = computed(() => props.module || {
  id: '',
  icon: 'mdi:puzzle-outline',
  editLink: '#',
  editLabel: { en: '', es: '' },
})
const displayTitle = computed(() => _(props.page.title || {}))

const enabled = computed({
  get: () => props.page.enabled === true,
  set: (value: boolean) => { props.page.enabled = value },
})
const title = computed({
  get: () => (props.page.title as any)?.[language.value.id] || '',
  set: (value: string) => {
    if (!props.page.title) props.page.title = {} as any
    ;(props.page.title as any)[language.value.id] = String(value || '')
  },
})

const absoluteLink = computed(() => {
  const slug = String(props.page.slug || '').replace(/^\/+/, '')
  if (slug === 'index') return baseUrl + '/'
  return baseUrl + '/' + slug
})

const sectionsLink = computed(() => {
  const slug = String(props.page.slug || '').replace(/^\/+/, '')
  if (!slug) return '#'
  return '/dashboard/page/' + slug + '/sections'
})

const sectionCount = computed(() => sections.value.filter((s: any) => String(s.Page) === String(props.page._id)).length)

const updatePage = async () => {
  if (isModulePage.value || !props.page._id) return
  await post('page/update', { page: props.page })
  pagesStore.updateOne(props.page as any)
  success(_(labels.updated))
}

const deletePage = async () => {
  if (isModulePage.value || !props.page._id || isHome.value) return
  await get('page/delete', { _id: props.page._id })
  pagesStore.deleteOne(props.page as any)
  success(_(labels.deleted))
}
</script>

<template lang="pug">
Card(type="alpha" style="position: relative; padding: 0.5rem 1rem")
  .header(style="display: flex; justify-content: flex-start; align-items: center; gap: 0.75rem; cursor: pointer" @click="toggleExpanded")
    Icon(name="mdi:chevron-right" :style="chevronStyle" style="transition: 0.5s; font-size: 2rem")
    Icon(v-if="isModulePage" :name="moduleInfo.icon" style="font-size: 1.5rem; color: var(--color-hl, #369)")
    Icon(v-else-if="isHome" name="mdi:home" style="font-size: 1.5rem; color: var(--color-warning, #c96)")
    h3 {{ displayTitle }}
    .header-actions
      NuxtLink.module-edit(v-if="isModulePage" :to="moduleInfo.editLink" @click.stop)
        Icon(:name="moduleInfo.icon")
        span {{ _(moduleInfo.editLabel) }}
      Icon.status-icon(name="mdi:checkbox-marked-circle" style="color: var(--color-success); font-size: 1.5rem" v-if="page.enabled")
      Icon.status-icon(name="mdi:stop-circle" style="color: var(--color-warning); font-size: 1.5rem" v-if="!page.enabled")
  .grid(v-show="expanded" style="transition: 0.5s")
    div.l {{ _(labels.enabled) }}
    DashboardCheckbox(v-if="!isModulePage" v-model="enabled")
    .module-status(v-else)
      Icon(name="mdi:checkbox-marked-circle")
      span {{ _(labels.modulePage) }}
    div.l {{ _(labels.title) }}
    EInput(v-model="title" :disabled="isModulePage")
    div.l {{ _(labels.slug) }}
    div
      EInput(v-model="page.slug" :disabled="isHome || isModulePage")
    template(v-if="!isModulePage")
      div.l {{ _(labels.sections) }}
      div
        NuxtLink.section-link(:to="sectionsLink")
          Icon(name="mdi:text-box-edit-outline")
          span {{ _(labels.editSections) }}
          span.section-count {{ sectionCount }}
    div
    div.note
      | {{ _(labels.accessible) }}&nbsp;
      a(target="_blank" :href="absoluteLink") {{ absoluteLink }}
    template(v-if="isHome")
      div
      div.note.home-note
        Icon(name="mdi:information-outline")
        span {{ _(labels.homeNote) }}
    div(style="grid-column: 1/-1; display: flex; justify-content: flex-start; margin-top: 2rem; padding-top: 1.5rem")
      EButton(size="sm" v-if="!isHome && !isModulePage" type="danger" @click="deletePage") {{ _(labels.delete) }}
      NuxtLink.module-link(v-if="isModulePage" :to="moduleInfo.editLink")
        Icon(:name="moduleInfo.icon")
        span {{ _(moduleInfo.editLabel) }}
      EButton(size="sm" v-if="!isModulePage" type="success" @click="updatePage" style="margin-left: auto") {{ _(labels.update) }}
</template>

<style lang="stylus" scoped>
.grid
  display grid
  grid-template-columns 1fr 4fr
  grid-template-rows auto
  grid-row-gap 0.5rem
  padding-top 0.75rem

.l
  display flex
  justify-content flex-end
  align-items center
  padding-right 1rem

.note
  font-size 0.8rem
  a
    color var(--color-hl, #369)
    text-decoration underline

.home-note
  display flex
  align-items center
  gap 0.5rem
  color var(--color-warning, #c96)

.module-status
  display inline-flex
  align-items center
  gap 0.4rem
  color var(--color-success)
  font-weight 600

.header-actions
  margin-left auto
  display flex
  align-items center
  gap 0.75rem

.module-edit
  display inline-flex
  align-items center
  gap 0.4rem
  min-height 2rem
  padding 0 0.75rem
  color var(--color-main-text)
  border var(--control-border-width-base) solid var(--color-main-border)
  border-radius var(--control-border-radius)
  font-size 0.85rem
  font-weight 600
  text-decoration none
  white-space nowrap
  &:hover
    border-color var(--color-main)

.module-link
  display inline-flex
  align-items center
  justify-content center
  gap 0.4rem
  min-height 2rem
  padding 0 0.75rem
  // Line up with the header edit button, which sits left of the status icon
  // (icon width + header gap).
  margin-left auto
  margin-right 2.25rem
  color var(--color-main-text)
  border var(--control-border-width-base) solid var(--color-main-border)
  border-radius var(--control-border-radius)
  font-size 0.85rem
  font-weight 600
  text-decoration none
  &:hover
    border-color var(--color-main)

.section-link
  display inline-flex
  align-items center
  gap 0.5rem
  color var(--color-hl, #369)
  text-decoration none
  &:hover span:first-of-type
    text-decoration underline

.section-count
  min-width 1.5rem
  padding 0 0.4rem
  border-radius 999px
  background-color var(--color-main-soft, #eee)
  color var(--color-main, #333)
  font-weight 600
  font-size 0.8rem
  text-align center

h3
  font-size 1rem
  margin 0
</style>
