import { storeToRefs } from 'pinia'
import type { ID, Account } from "#eve-core/shared/types";


export default function useAccount ( params:{ _id: ID } ) {
  console.info('useAccount', params)

  const router = useRouter()
  const accountsStore = AccountsStore()
  const { data: accounts } = storeToRefs(accountsStore)

  const { IMAGES_BASE_URI } = useEnv()
  const { get, post } = useApi()
  const { 
    deleteAccount: deleteAccountRequest, 
    updateAccount: updateAccountRequest 
  } = useRequests()
  const { languages } = useLanguages()

  const { warning, error, success } = useToaster()

  const account = computed( () => {
    console.info(accounts.value)
    const account = accounts.value.find( (account:Account) => {
      if (params._id) {
        return account._id == params._id
      }
      return false
    })
    console.info('account',account)
    return account
    
    // || {
      // firstName: '',
      // lastName: ''
    // }
  })

  const name = computed( {
    get() {
      const acc = account.value as Partial<Account> | undefined
      const full = [acc?.firstName, acc?.lastName].filter(Boolean).join(' ').trim()
      return full || acc?.email || ''
    },
    set(name:string) {
      if (!account.value) return
      const [firstName, lastName] = name.split(' ')
      account.value.firstName = firstName
      account.value.lastName = lastName
    }
  })

  const email = computed( {
    get() {
      return account.value.email
    },
    set(str:string) {
      account.value.email = str
    }
  })

  const phone = computed( {
    get() {
      return account.value.phone
    },
    set(str:string) {
      account.value.phone = str
    }
  })

  const role = computed( {
    get() {
      return account.value.role
    },
    set(val:string) {
      account.value.role = val
    }
  })

  const deleteAccount = async () => {
    console.info('deleteAccount()', account.value._id )
    return await deleteAccountRequest(account.value) 
  }

  const updateAccount = async () => {
    console.info('updateAccount()', account.value._id )
    const updated = await updateAccountRequest(account.value)

    if (!updated) {
      error('Could not update the account')
      return false
    }

    success('Account saved')
    return true
  }

  return {
    account,
    name,
    email,
    phone,
    role,
    update: updateAccount,
    delete: deleteAccount
  }

}