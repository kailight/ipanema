export default function useApp() {

  const { language } = useUser()
  const { initApp } = useRequests()

  const configStore = ConfigStore()
  const { config } = storeToRefs(configStore)
  
  const whatsAppLink = computed( () => {
    const phone = config.value.business?.phone || ''
    return 'https://wa.me/'+phone.replace(/[^0-9]/g,'')
  })

  const mode:ComputedRef<'dev'|'prod'> = computed( () => {
    return useEnv().MODE === 'dev' ? 'dev' : 'prod'
  })

  const phone = computed( () => {
    return config.value?.business?.phone
  })

  const email = computed( () => {
    return config.value?.business?.email
  })

  const address = computed( () => {
    const street = config.value?.business?.address
    const city = config.value?.business?.city
    const country = config.value?.business?.country
    let address = street
    if (city) {
      address += ', '+city
    }
    if (country) {
      address += ', '+country
    }
    return address
  })

  const id = computed( () => language?.value?.id )

  const _ = (translationOptions: MaybeRef<Translatable> | undefined, ...args: any): string => {
    const options = unref(translationOptions)
    const lang: 'en' | 'es' | 'ru' = language?.value?.id || 'en'

    if (options === undefined || options === null) {
      return 'error'
    }
    if (typeof options !== 'object') {
      return String(options)
    }
    if (options[lang]) {
      return options[lang]
    }
    // Somatrix ships Russian-only for now; a record may legitimately have no
    // English value yet. Fall back to Russian before giving up.
    if (options['ru']) {
      return options['ru']
    }
    if (options['en']) {
      return options['en']
    }
    return ''
  }

  const init = async () => {
    console.info('App.init()');
    return initApp()
  }

  const blockedDays = computed({
    get() {
      const bd = config.value.services?.blockedDays || []
      return bd
    },
    set(newVal) {
      const cfg = config.value
      const sorted = [...newVal].sort()

      cfg.services = cfg.services || { enabled: [] }
      cfg.services.blockedDays = sorted
      configStore.setConfig(cfg)
    }
  })

  const phoneLink = computed( () => 'tel:' + (phone.value || ''))

  const business = computed( () => {
    return config.value?.business
  })

  const APP_ID = computed( () => useEnv().APP_ID )

  return {
    _,
    mode,
    init,
    phone,
    phoneLink,
    email,
    whatsAppLink,
    address,
    config,
    blockedDays,
    business,
    APP_ID
  }

}