import type EveModule from '../../types/EveModule'

export default async function useEveModules() {
  const { data, refresh } = await useAsyncData('eve-modules', () => {
    return $fetch<{ modules: EveModule[] }>('/api/modules')
  }, { default: () => ({ modules: [] }) })

  const modules = computed(() => data.value?.modules || [])

  const update = async (id: string, enabled: boolean, options?: Record<string, any>) => {
    const result = await $fetch<{ success: boolean, module: EveModule }>(`/api/modules/${id}/enable`, {
      method: 'POST',
      body: { enabled, options },
    })
    await refresh()
    return result
  }

  return { modules, update, refresh }
}
