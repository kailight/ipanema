import type { Page } from '../../shared/types'

export default function usePages() {
  const pagesStore = PagesStore()
  const { data: pages } = storeToRefs(pagesStore)

  const sortedPages = computed<Page[]>(() => {
    return pages.value.slice().sort((a, b) => {
      const ai = a.slug === 'index' ? -1 : 0
      const bi = b.slug === 'index' ? -1 : 0
      if (ai !== bi) return ai - bi
      return Number(a.weight || 0) - Number(b.weight || 0)
    })
  })

  return { pages: sortedPages, pagesStore }
}
