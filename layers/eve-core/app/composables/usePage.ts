import type { Page } from '../../shared/types'

export default function usePage(slug: string | Ref<string>) {
  const { pages } = usePages()
  const pageSlug = computed(() => unref(slug))
  const page = computed<Page | null>(() => {
    return pages.value.find((item) => item.slug === pageSlug.value) || null
  })
  return { page }
}
