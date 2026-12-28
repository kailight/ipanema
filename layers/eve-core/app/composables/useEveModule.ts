import type EveModule from '../../types/EveModule'

export default async function useEveModule(id: string) {
  const { data, refresh } = await useAsyncData(`eve-module-${id}`, () => {
    return $fetch<{ module: EveModule | null }>(`/api/modules/${id}`)
  }, { default: () => ({ module: null }) })

  const module = computed(() => data.value?.module || null)
  const enabled = computed(() => {
    const item = module.value
    return !!item && item.enabled === true && item.installStatus === 'installed'
  })
  const options = computed(() => module.value?.options || {})

  return { module, enabled, options, refresh }
}
