<script lang="ts" setup>
import type { Page } from '#eve-core/shared/types'

const { get } = useApi()
const { pages, pagesStore } = usePages()
const { _ } = useApp()
const { success } = useToaster()
const { pageTitle } = useDashboard()
const { enabled: faqEnabled } = await useEveModule('eve-faq')
const { enabled: blogEnabled } = await useEveModule('eve-blog')

const labels = {
  pages: { en: 'Pages', es: 'Paginas' },
  create: { en: 'Create', es: 'Crear' },
  created: { en: 'Page created', es: 'Pagina creada' },
}

type ModulePageInfo = {
  id: string
  icon?: string
  editLink: string
  editLabel: { en: string, es: string }
}

type PageItem = Page & { module?: ModulePageInfo }

const modulePages = computed<PageItem[]>(() => {
  const items: PageItem[] = []
  const hasPage = (slug: string) => pages.value.some(page => page.slug === slug)

  if (faqEnabled.value && !hasPage('faq')) {
    items.push({
      _id: 'module:eve-faq' as any,
      Source: '',
      slug: 'faq',
      title: { en: 'FAQ', es: 'Preguntas frecuentes' },
      enabled: true,
      weight: 0,
      indexable: true,
      module: {
        id: 'eve-faq',
        icon: 'mdi:help-circle-outline',
        editLink: '/dashboard/faq',
        editLabel: { en: 'Edit FAQ', es: 'Editar FAQ' },
      },
    })
  }

  if (blogEnabled.value && !hasPage('blog')) {
    items.push({
      _id: 'module:eve-blog' as any,
      Source: '',
      slug: 'blog',
      title: { en: 'Blog', es: 'Blog' },
      enabled: true,
      weight: 0,
      indexable: true,
      module: {
        id: 'eve-blog',
        icon: 'mdi:pen',
        editLink: '/dashboard/blog',
        editLabel: { en: 'Edit Blog', es: 'Editar Blog' },
      },
    })
  }

  return items
})

const listPages = computed<PageItem[]>(() => [...pages.value, ...modulePages.value])

onMounted(() => {
  pageTitle.value = labels.pages
})

const loadAll = async () => {
  const data = await get<{ pages: Page[] }>('pages/all')
  pagesStore.setAll(data?.pages || [])
}

const createPage = async () => {
  const data = await get<{ page: Page }>('page/create')
  if (data?.page) {
    pagesStore.addOne(data.page as any)
    success(_(labels.created))
  }
}

await loadAll()
</script>

<template lang="pug">
DashboardPage.pages-page
  .list
    DashboardCardPage(
      v-for="page of listPages"
      :page="page"
      :module="page.module"
      :key="page._id"
    )
  .bar
    EButton(type="success" @click="createPage") {{ _(labels.create) }}
</template>

<style lang="stylus" scoped>
.pages-page
  padding-bottom 6rem

.list
  display grid
  grid-template-columns 1fr
  gap 1rem

.bar
  position fixed
  bottom 0
  left 6rem
  right 0
  min-height 4rem
  display flex
  justify-content flex-end
  align-items center
  padding 0 2rem
  background-color var(--color-main-soft)
  // Below dialogs (#dialog-overlay is z-index 999).
  z-index 880
  font-size 1rem
  color #fff
</style>
