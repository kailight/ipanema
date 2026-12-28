import { storeToRefs } from 'pinia'
import type { ID } from "#eve-core/shared/types";

export default function useAdmin () {

  const { _ } = useApp()
  const _pageTitle = useState('dashboard-page-title', () => '')
  const _showFilters = useState('dashboard-show-filters', () => false)

  const pageTitle = computed( {
    get() {
      return _pageTitle.value || { en: 'Page Title', es: 'Titulo' }
    },
    set(title:string|Translatable|Ref<Translatable>) {
      const value:any = (title as any)?.value ?? title
      if (typeof value === 'string') {
        _pageTitle.value = { en: value, es: value }
        return true
      }
      if (value?.en || value?.es) {
        _pageTitle.value = value
        return true
      }
    }
  })

  const showFilters = computed( {
    get() {
      return _showFilters.value || false
    },
    set(val:boolean) {
      _showFilters.value = val
    }
  }) 

  return {
    showFilters,
    pageTitle
  }

}