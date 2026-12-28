/**
 * Текущий тенант публичной части: адрес бизнеса из поддомена.
 *
 * В кабинете бизнес определяется по аккаунту (`useBusiness`), а на публичной
 * странице — по Host: `example.localhost` или `example.ipanema.app`. Значение
 * фиксируется в `useState`, чтобы SSR и клиент видели один и тот же адрес и не
 * было расхождения при гидратации.
 */
export default function useTenant() {
  const slug = useState<string | null>('ipn-tenant-slug', () => {
    const host = import.meta.server
      ? String(useRequestHeaders(['host']).host || '')
      : window.location.hostname
    return slugFromHostname(host)
  })

  const isTenant = computed(() => Boolean(slug.value))

  /** Ссылка на публичную страницу тенанта для показа/копирования. */
  const publicPath = computed(() => (slug.value ? `/b/${slug.value}` : ''))

  return { slug, isTenant, publicPath }
}
