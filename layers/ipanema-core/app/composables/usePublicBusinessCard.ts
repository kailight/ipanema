/**
 * Публичная карточка бизнеса для шапки и подвала.
 *
 * На поддомене тенанта (`example.localhost`) и запасном пути `/b/<slug>` —
 * это сам бизнес: название, контакты. На лендинге (`localhost`) бизнеса нет,
 * поэтому запрос не делается, а шапка и подвал показывают бренд Ipanema.
 */
export default function usePublicBusinessCard() {
  const route = useRoute()
  const { isTenant } = useTenant()
  const { get } = useApi()

  /** Slug из запасного пути `/b/<slug>` (для площадок без wildcard-DNS). */
  const slugFromRoute = computed(() => {
    const match = route.path.match(/^\/b\/([^/?#]+)/)
    return match ? match[1] : ''
  })

  const businessView = computed(() => isTenant.value || Boolean(slugFromRoute.value))

  // Ключ один для шапки и подвала: payload у них общий, лишнего запроса нет.
  const { data } = useAsyncData(
    'ipn-public-business-card',
    () => (businessView.value
      ? get<any>('public/business', slugFromRoute.value ? { business: slugFromRoute.value } : undefined)
      : Promise.resolve(null)),
    { default: () => null, watch: [slugFromRoute] },
  )

  return {
    businessView,
    business: computed(() => data.value?.business || null),
  }
}
