import { storeToRefs } from 'pinia'

export default function useUser () {

  const languageCookie = useCookie('language')
  const router = useRouter()
  const userStore = UserStore()

  const { user } = storeToRefs(userStore)
  const { loginUser, logoutUser, uploadAvatar } = useRequests()
  const { languages } = useLanguages()

  const { error, success } = useToaster()

  const signIn = async ({ email, password } : { email: string, password: string }) => {
    console.info('user.signIn()', email, password )

    if (!email) {
      error('Please enter email')
      return false
    }
    if (!password) {
      error('Please enter password')
      return false
    }

    if (isAuthorized.value) {
      if (user.value.email === email) {
        return true
      }
    }

    const login = email

    return await loginUser( { login, password } )
  }

  const updateAccount = async () => {
    console.info('user.updateAccount()');
    return true
  }

  const setAvatar = async (binaryData: Blob, crop?: { x: number, y: number, size: number }) => {
    const data = await uploadAvatar(binaryData as any, crop)
    const nextAvatarUrl = data?.account?.avatarUrl
    if (!nextAvatarUrl) {
      return false
    }
    userStore.update({ avatarUrl: nextAvatarUrl })
    return nextAvatarUrl
  }

  const signOut = async () => {
    console.info('user.signOut()')

    // Leave the private area before clearing the account. The dashboard layout
    // swaps its page for the sign-in gate when the role disappears; unmounting
    // the page that way leaves the router unable to repaint the public layout.
    await router.push('/')
    userStore.reset()
    success('Bye!')

  }

  const isAuthorized = computed(() => {
    return !!user.value?.role
  })

  const isDeveloper = computed(() => {
    return user.value?.role === 'developer'
  })

  const isAdminOrDeveloper = computed(() => {
    return user.value?.role === 'admin' || user.value?.role === 'developer'
  })

  const isAdmin = computed(() => {
    return user.value?.role === 'admin' || user.value?.role === 'developer'
  })

  const isManager = computed(() => {
    return user.value?.role === 'manager'
  })

  const isTransport = computed(() => {
    return user.value?.role === 'transport'
  })

  const signUp = () => {
    console.info('user.signUp()');
  }

  const avatarUrl = computed(() => {
    return user.value.avatarUrl || '/avatar-anonymous.png'
  })

  const dropAdminPrivileges = () => {
    console.info('user.dropAdminPrivileges()');

    userStore.setUser({
      ...user.value,
      role: undefined
    })

    success('Bye admin privileges!')
    router.push('/')

  }

  const setCurrency = (currency:string) => {
    userStore.update( { currency } )
  }

  const name = computed( () => {
    const u = user.value || {}
    const full = [u.firstName, u.lastName].filter(Boolean).join(' ').trim()
    return full || u.email || ''
  })

  const paymentMethod = computed( {
    get() {
      return user?.value.paymentMethod || 'cash'
    },
    set(method:string) {
      userStore.update( { paymentMethod: method } )
    }
  })

  const language = computed( {
    get() {
      const list = languages?.value || []
      const saved = languageCookie.value || user?.value?.language
      const found = list.find( (l:any) => l.id === saved )
      if (found) return found
      // A fresh visitor has no choice saved yet. Use the first language the
      // deployment actually ships instead of assuming English.
      return list[0]
    },
    set(language:any) {
      languageCookie.value = language
      userStore.update( { language } )
    }
  })

  const phone = computed( {
    get() {
      return user.value?.phone || ''
    },
    set(phone:string) {
      userStore.update( { phone } )
    }
  })

  const address = computed( {
    get() {
      return user.value?.address || {}
    },
    set(address:any) {
      userStore.update( { address } )
    }
  })

  const adults = computed( {
    get() {
      return user.value?.adults || 1
    },
    set(adults:number) {
      userStore.update( { adults } )
    }
  })

  const children = computed( {
    get() {
      return user.value?.children || 0
    },
    set(children:number) {
      userStore.update( { children } )
    }
  })

  const book = () => {
    console.info('book(ing)');
  }

  const role = computed(() => {
    return user.value?.role
  })

  return {
    user,
    name,
    signIn,
    isAuthorized,
    isAdmin,
    isAdminOrDeveloper,
    isManager,
    isDeveloper,
    isTransport,
    signOut,
    avatarUrl,
    updateAccount,
    setAvatar,
    signUp,
    dropAdminPrivileges,
    setCurrency,
    language,
    paymentMethod,
    phone,
    adults,
    children,
    address,
    book,
    role
  }

}
