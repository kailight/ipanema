import type { Section } from "#eve-core/shared/types";

export default function useSections() {
  const { success } = useToaster()
  const { _ } = useApp()
  const { post } = useApi()

  const sectionsStore = SectionsStore()
  const { data: sections } = storeToRefs(sectionsStore)

  const updateSection = async (section: Section) => {
    const data = await post<{ success: boolean, section?: Section }>('dashboard/section/update', { section })
    if (data?.success) {
      success(_({ en: 'Section updated', es: 'Seccion actualizada' }))
      sectionsStore.updateOne((data.section || section) as any)
    }
  }

  return { sections, updateSection }
}
