import type { Page } from '../../shared/types'

export const PagesStore = defineCollectionStore<Page>('pages-store', {
  state: () => ({ _data: [] }),
  getters: {
    data: state => state._data,
  },
  persist: false,
})
