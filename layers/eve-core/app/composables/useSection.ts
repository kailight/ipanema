import type { Section, Translatable } from "#eve-core/shared/types";

export default function useSection(id: string) {
  const sectionsStore = SectionsStore()
  const { data: sections } = storeToRefs(sectionsStore)
  const { _ } = useApp()

  const section = computed<Section | undefined>(() => {
    return (sections?.value || []).find((s: any) => s.id === id)
  })

  const translatable = (key: string) => {
    const s: any = section.value
    const translation = s?.translations?.find((t: any) => t.id === key)
    if (!translation) return { en: '', es: '' } as Translatable
    return (translation.t || { en: '', es: '' }) as Translatable
  }

  const translate = (key: string) => computed(() => {
    const t = translatable(key)
    const val = _(t as any)
    return val || ''
  })

  const enabled = computed(() => section.value?.enabled !== false)
  const vars = computed(() => (section.value as any)?.vars || {})

  return {
    section,
    id,
    translatable,
    translate,
    vars,
    enabled,
  }
}
