import type { Account } from "#eve-core/shared/types";

const roleFilter = ref('all')
const { success } = useToaster()

export default function useAccounts() {
  console.info('useAccounts()');

  const accountsStore = AccountsStore()
  const { data: accounts } = storeToRefs(accountsStore)
  const { adminLoadAccounts } = useRequests()

  // const tag = (strings, exp) => {
  //   const txt = strings[1]
  //   const amount = exp
  //   return `${amount} ${txt}`
  // }

  const loadAccounts = async () => {
    console.info('loadAccounts()');
    await adminLoadAccounts()
    const len = accounts?.value?.length || 0
    // success(tag`${len} total accounts`)
  }

  /**
   * `roleFilter` is the value picked in the Accounts subbar ('all' or a role
   * id). Keeping it here means the filter and the list stay in sync across the
   * page and any component that reuses the same list.
   */
  const filteredAccounts = computed( () => {
    const role = roleFilter.value || 'all'
    return accounts.value?.filter( (a:Account) => {
      if (role === 'all') return true
      return a.role === role
    }) || []
  })

  return {
    accounts,
    filteredAccounts,
    roleFilter,
    loadAccounts
  }

}
