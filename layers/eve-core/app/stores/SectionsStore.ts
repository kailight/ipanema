import type { Section } from '../../shared/types'

export const SectionsStore = defineCollectionStore<Section>('sections-store', {
  state: () => ({ _data: [] }),
  getters: {
    data: state => state._data,
  },
  persist: false,
})
