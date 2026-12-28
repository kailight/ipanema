/**
 * Текущий бизнес вошедшего (тенант кабинета).
 *
 * В отличие от публичной страницы, кабинет определяет бизнес по аккаунту, а не
 * по поддомену: сотрудник заходит на основной домен, и в Host адреса бизнеса нет.
 * Данные кладутся в `useState`, поэтому загрузка одна на сессию (SSR-safe) и
 * доступна и на верхней плашке, и на страницах кабинета.
 */
export default function useBusiness() {
  const { get } = useApi()

  const business = useState<any>('ipn-business', () => null)
  const role = useState<'owner' | 'staff' | null>('ipn-role', () => null)
  const counts = useState<Record<string, number>>('ipn-business-counts', () => ({}))
  const loading = useState<boolean>('ipn-business-loading', () => false)
  const loaded = useState<boolean>('ipn-business-loaded', () => false)

  /**
   * Грузит бизнес и счётчики кабинета. Ответ 401/403 не тостит (в шапке нет
   * смысла ругаться), но и не считается загруженным, чтобы повторный заход после
   * входа повторил запрос.
   */
  const load = async (force = false) => {
    if (loading.value) return business.value
    if (loaded.value && !force) return business.value

    loading.value = true
    try {
      const data = await get<any>('business/current')
      if (data?.business) {
        business.value = data.business
        role.value = data.role || null
        counts.value = data.counts || {}
        loaded.value = true
      }
      return business.value
    } catch {
      return business.value
    } finally {
      loading.value = false
    }
  }

  const reset = () => {
    business.value = null
    role.value = null
    counts.value = {}
    loaded.value = false
  }

  // Публичная страница брони этого бизнеса (по слагу, а не по поддомену).
  const publicPath = computed(() => (business.value?.slug ? `/b/${business.value.slug}` : ''))
  const isOwner = computed(() => role.value === 'owner')

  return { business, role, counts, loading, loaded, load, reset, publicPath, isOwner }
}
