import type { Account, Config } from "#eve-core/shared/types";

interface LoginUserResponse {
  account: Account
}

/**
 * Generic Eve request bundle.
 *
 * This only knows about domain-neutral collections: accounts, config,
 * languages, pages, sections and Eve images. Commerce/domain layers extend it
 * by composing this function and adding their own methods.
 */
export default function useRequests() {

  const { post, get } = useApi()
  const { error, success } = useToaster()

  const configStore = ConfigStore()
  const userStore = UserStore()
  const languagesStore = LanguagesStore()
  const accountsStore = AccountsStore()
  const sectionsStore = SectionsStore()
  const pagesStore = PagesStore()

  const loginUser = async ( { login, password }:{ login:string, password:string } ) => {
    console.info('requests.loginUser()');

    const data = await post<LoginUserResponse>('account/signIn', { login, password } )

    if ( !data?.account?._id ) {
      error('Please check your credentials and try again')
      return false
    }

    userStore.setUser(data.account)
    return true
  }

  const logoutUser = async () => {
    // Level 9 keeps the session on the server; level 1 has nothing to clear
    // here. Either way the persisted account is dropped below.
    try {
      await post('account/signOut')
    } catch {}
    userStore.reset()
  }

  const initApp = async () => {
    const { user } = useUser()
    const Account_id = user.value._id || ''
    const data = await get<any>('app/init', { Account_id } )

    configStore.setConfig(data.config)
    languagesStore.setAll(data.languages)
    accountsStore.setAll(data.accounts)
    sectionsStore.setAll(data.sections)
    if (data.pages) pagesStore.setAll(data.pages)

    // Accounts are shared by every app, while the signed-in user is cached in a
    // per-app persisted store. Refresh the cached profile from the database so
    // changes made elsewhere (for example a new avatar) are picked up on load.
    if (data.account) {
      userStore.update({
        _id: data.account._id,
        email: data.account.email,
        firstName: data.account.firstName,
        lastName: data.account.lastName,
        avatarUrl: data.account.avatarUrl || '',
        role: data.account.role,
        permissions: data.permissions || [],
      })
    }

    return data
  }

  const updateConfig = async (config:Config) => {
    console.info('updateConfig()', config);

    const data = await post<{ config: Config }>('dashboard/config/update', { config } )
    if (data?.config) {
      configStore.setConfig(data.config)
    }

    return true
  }

  const adminLoadAccounts = async () => {
    console.info('requests.adminLoadAccounts()')
    const data = await get<{ accounts: Account[] }>('admin/accounts/all')
    if (data?.accounts) {
      accountsStore.replaceMany(data.accounts)
    }
  }

  const adminCreateAccount = async (params:{ email:string, phone:string, role:string }) => {
    console.info('adminCreateAccount', params)
    const data = await post<{ account: Account, password: string }>('admin/account/create', params)
    if (data?.account) {
      accountsStore.addOne(data.account)
    }
    return data || {}
  }

  const updateAccount = async (account:Account) => {
    console.info('updateAccount', account)
    const data = await post<{ account: Account }>('admin/account/update', { account })
    if (data?.account) {
      // Merge instead of replacing so client-only state (`expanded`) survives
      // a save and the row stays open.
      accountsStore.replaceOne(data.account)
      return data.account
    }
    return false
  }

  const deleteAccount = async (account:Account) => {
    console.info('deleteAccount', account)
    const data = await post<{ account: Account }>('admin/account/delete', { _id: account._id })
    if (data?.account) {
      accountsStore.deleteOne(data.account)
    }
  }

  const upload = async (binaryData:BinaryData, ImagePreset:string) => {
    console.info('upload()', ImagePreset)

    if (!ImagePreset) {
      error('No ImagePreset')
      return
    }

    const response = await fetch('/api/eve/image/upload', {
      method: 'post',
      body: binaryData,
      headers: { preset: ImagePreset }
    })

    const data = await response.json() as any

    if (!data.eveImage?._id) {
      error('Failed to upload image')
      return false
    }

    return data.eveImage
  }

  const uploadAvatar = async (binaryData: BinaryData, crop?: { x: number, y: number, size: number }) => {
    if (!binaryData) {
      error('binaryData is required')
      return false
    }

    // The crop square is in original-image pixels; the server extracts it before
    // generating the square avatar variants.
    const query = crop
      ? `?x=${crop.x}&y=${crop.y}&size=${crop.size}`
      : ''

    const response = await fetch(`/api/account/upload-avatar${query}`, {
      method: 'post',
      body: binaryData,
    })

    const data = await response.json() as any

    if (!data?.account?.avatarUrl) {
      error('Failed to upload avatar')
      return false
    }

    return data
  }

  const updateEveImage = async (image:any, updateInStore:boolean = false) => {
    console.info('updateEveImage()', image)

    const data:any = await post('eve/image/update', { eveImage: image } ) || {}
    if (data.success) {
      return data.eveImage
    }
    return false
  }

  const deleteEveImage = async (image:any) => {
    console.info('deleteEveImage()', image._id)

    const data:any = await post('eve/image/delete', { image_id: image._id } ) || {}
    return !!data.success
  }

  const adminLoadStats = async() => {
    console.info('adminLoadStats()')

    const data:{stats:[any]} = await get('admin/stats/all') || { stats: [] }

    return data?.stats
  }

  const adminLoadStatsCharts = async(params:Record<string, any> = {}) => {
    console.info('adminLoadStatsCharts()', params)

    const data = await get('admin/stats/charts', params) || {}

    return data
  }

  const adminLoadSitesStatus = async(refresh = false) => {
    console.info('adminLoadSitesStatus()', refresh)

    return await get('admin/sites/status', refresh ? { refresh: 1 } : {}) || {}
  }

  const eveAdminBuildColorPalette = () => {
    console.info('eveAdminBuildColorPalette')
  }

  return {
    loginUser,
    logoutUser,
    initApp,
    updateConfig,
    adminLoadAccounts,
    adminCreateAccount,
    updateAccount,
    deleteAccount,
    upload,
    uploadAvatar,
    updateEveImage,
    deleteEveImage,
    adminLoadStats,
    adminLoadStatsCharts,
    adminLoadSitesStatus,
    eveAdminBuildColorPalette,
  }

}
