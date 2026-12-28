export const AccountsStore = defineCollectionStore('accounts-store',{
  state: () => ({_data: []}),
  getters: {
    data: state => state._data,
  },
  persist: false
})