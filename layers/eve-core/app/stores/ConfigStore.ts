import type { Config } from '#eve-core/shared/types'

const ConfigStore = defineEntityStore<Config>('config-store', {
  state: () => ({
    _data: {
      categories: { enabled: [] },
      services: { enabled: [] },
    }
  }),
  actions: {
    setConfig(configData: Config) {
      console.info('configStore.setConfig()', configData)
      this.set(configData)
    },
    enableCategory(id: string) {
      console.info('ConfigStore.enableCategory()', id)
      if (!this._data.categories.enabled.includes(id)) {
        this._data.categories.enabled.push(id)
      }
    },
    disableCategory(id: string) {
      console.info('ConfigStore.disableCategory()', id)
      const c = this._data.categories.enabled
      if (c.includes(id)) {
        c.splice(c.indexOf(id), 1)
      }
    },
    enableService(id: string) {
      console.info('ConfigStore.enableService()', id)
      if (!this._data.services.enabled.includes(id)) {
        this._data.services.enabled.push(id)
      }
    },
    disableService(id: string) {
      console.info('ConfigStore.disableService()', id)
      const c = this._data.services.enabled
      if (c.includes(id)) {
        c.splice(c.indexOf(id), 1)
      }
    },
  },
  getters: {
    enabledServices: state => state._data?.services?.enabled ?? [],
    enabledCategories: state => state._data?.categories?.enabled ?? [],
    config: state => state._data as Config,
  },
  persist: true
})

export default ConfigStore