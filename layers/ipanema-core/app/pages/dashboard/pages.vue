<script setup lang="ts">
/**
 * Страницы публичного сайта бизнеса — «Simple ipanema editor» (ТЗ 3.6.1).
 *
 * Здесь только список страниц: название, адрес, число блоков и переключатель
 * «включена». Блоки (обложка, «О нас», контакты, галерея, FAQ) редактируются на
 * отдельной странице `/dashboard/page/<slug>/sections` — так же, как в tainolab
 * (`pages` — список, `page/.../sections` — редактор секций). Главная страница
 * `home` неудаляема и не переименовывается: на ней живёт форма брони.
 */
definePageMeta({ layout: 'dashboard' })

const { get, post } = useApi()
const { success } = useToaster()
const { pageTitle } = useDashboard()

onMounted(() => { pageTitle.value = 'Страницы' })

// `deep: true` обязателен: `useAsyncData` хранит данные в `shallowRef`, иначе
// переключатель «включена» менял бы объект, но не перерисовывал карточку.
const { data, refresh } = await useAsyncData('ipn-content-pages', async () => {
  const res = await get<{ pages: any[] }>('content/pages/list')
  return { pages: res?.pages || [] }
}, { deep: true, default: () => ({ pages: [] }) })

const pages = computed<any[]>(() => data.value?.pages || [])

/** Адрес редактора блоков выбранной страницы. */
const sectionsLink = (page: any) => `/dashboard/page/${page.slug}/sections`

// --- Страницы -----------------------------------------------------------------
const pageDialog = ref(false)
const editingPage = ref<any | null>(null)
const pageForm = reactive({ title: '', slug: '' })
const pageBusy = ref(false)

const openNewPage = () => { editingPage.value = null; pageForm.title = ''; pageForm.slug = ''; pageDialog.value = true }
const openEditPage = (page: any) => { editingPage.value = page; pageForm.title = page.title; pageForm.slug = page.slug; pageDialog.value = true }

const savePage = async () => {
  if (pageBusy.value) return
  pageBusy.value = true
  try {
    await post('content/pages/save', {
      ...(editingPage.value?._id ? { _id: editingPage.value._id } : {}),
      title: pageForm.title,
      slug: pageForm.slug || pageForm.title,
    })
    success(editingPage.value ? 'Страница сохранена' : 'Страница создана')
    pageDialog.value = false
    await refresh()
  } finally {
    pageBusy.value = false
  }
}

const setPageEnabled = async (page: any, value: boolean) => {
  const previous = page.enabled
  page.enabled = value
  try {
    // Только переключатель: заголовок нужен, чтобы пройти проверку имени страницы.
    await post('content/pages/save', { _id: page._id, title: page.title, enabled: value })
  } catch {
    // тост показан слоем API — возвращаем состояние переключателя назад
    page.enabled = previous
  }
}

const pageToRemove = ref<any | null>(null)
const removePageBusy = ref(false)
const askRemovePage = (page: any) => { pageToRemove.value = page }
const removePage = async () => {
  if (removePageBusy.value || !pageToRemove.value) return
  removePageBusy.value = true
  try {
    await post('content/pages/delete', { _id: pageToRemove.value._id })
    success('Страница удалена')
    pageToRemove.value = null
    await refresh()
  } finally {
    removePageBusy.value = false
  }
}
</script>

<template lang="pug">
DashboardPage
  .head
    div
      h1.title Страницы
      p.sub Публичная страница бизнеса: обложка, «О нас», контакты, галерея и FAQ
    .actions
      EButton(type="primary" @click="openNewPage")
        Icon(name="mdi:plus")
        span Новая страница

  .list(v-if="pages.length")
    Card.alpha.page(v-for="page in pages" :key="page._id" type="alpha" :class="{ off: !page.enabled }")
      .page-head
        Icon.page-icon(:name="page.isHome ? 'mdi:home-outline' : 'mdi:file-document-outline'")
        .page-body
          .page-title
            span.name {{ page.title }}
            DashboardStatusTag(v-if="page.isHome" text="Главная" tone="success")
          .page-meta
            span.path /{{ page.slug }}
            span.dot ·
            span {{ page.sectionsCount || 0 }} блоков
        .page-state
          //- Главную страницу выключить нельзя: на ней живёт форма брони.
          Icon.state-lock(
            v-if="page.isHome"
            name="mdi:lock-outline"
            title="Главную страницу нельзя выключить"
          )
          Switch(
            v-else
            label="Страница включена"
            :model-value="page.enabled"
            @update:model-value="(value) => setPageEnabled(page, value)"
          )
      .page-actions
        EButton(size="sm" type="danger" v-if="!page.isHome" @click="askRemovePage(page)") Удалить
        .group
          EButton(size="sm" type="hollow" @click="openEditPage(page)") Изменить
          NuxtLink.page-open(:to="sectionsLink(page)")
            Icon(name="mdi:view-dashboard-outline")
            span Блоки

  DashboardEmpty(
    v-else
    icon="mdi:file-document-outline"
    title="Страниц пока нет"
    text="Создайте страницу и наполните её блоками — они появятся на публичной странице брони."
  )
    EButton(type="primary" @click="openNewPage") Новая страница

  //- Диалог страницы
  DashboardFormDialog(
    v-model="pageDialog"
    :title="editingPage ? 'Изменить страницу' : 'Новая страница'"
    confirm-label="Сохранить"
    :busy="pageBusy"
    @confirm="savePage"
  )
    EInput(v-model="pageForm.title" label="Название" placeholder="Например: Правила посещения")
    EInput(
      v-model="pageForm.slug"
      label="Адрес страницы"
      hint="Латиницей; по нему строится ссылка"
      placeholder="pravila"
      :disabled="Boolean(editingPage?.isHome)"
    )

  DashboardFormDialog(
    :model-value="Boolean(pageToRemove)"
    title="Удалить страницу?"
    confirm-label="Удалить"
    danger
    :busy="removePageBusy"
    @update:model-value="(value) => { if (!value) pageToRemove = null }"
    @confirm="removePage"
  )
    p.dim(v-if="pageToRemove") Страница «{{ pageToRemove.title }}» и все её блоки будут удалены.
</template>

<style lang="stylus" scoped>
.head
  display flex
  flex-wrap wrap
  align-items flex-end
  justify-content space-between
  gap 1rem
  margin-bottom 1.25rem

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

.page
  display flex
  flex-direction column
  gap 0.6rem

.page.off
  opacity 0.6

.page-head
  display flex
  align-items center
  gap 0.75rem
  min-width 0

.page-icon
  font-size 1.6rem
  color var(--color-main-text)
  flex-shrink 0

.page-body
  min-width 0

.page-title
  display flex
  align-items center
  gap 0.5rem

.name
  font-weight 600

.page-meta
  display flex
  align-items center
  gap 0.4rem
  font-size var(--type-sm)
  color var(--color-text-muted)

.path
  font-family var(--font-family-mono, monospace)

.page-tools
  display flex
  align-items center
  justify-content space-between
  gap 0.75rem
  margin-top auto
  padding-top 0.5rem

.page-state
  margin-left auto
  display flex
  align-items center
  color var(--color-text-muted)

.state-lock
  font-size 1.3rem

.page-open
  display inline-flex
  align-items center
  gap 0.4rem
  min-height 2rem
  padding 0 0.75rem
  color var(--color-main-text)
  border 1px solid var(--color-main-border)
  border-radius var(--control-radius, 0.4rem)
  font-size 0.85rem
  font-weight 600
  text-decoration none
  white-space nowrap
  &:hover
    border-color var(--color-main)
    background-color var(--color-main-soft)

.page-actions
  display flex
  align-items center
  justify-content space-between
  gap 0.5rem

// «Изменить» и «Блоки» стоят рядом у правого края карточки.
.page-actions .group
  display flex
  align-items center
  gap 0.5rem
  margin-left auto

.dim
  margin 0
  color var(--color-text-muted)
</style>
