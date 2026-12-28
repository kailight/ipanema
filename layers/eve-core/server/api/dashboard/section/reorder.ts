import type { Section } from '#eve-core/shared/types'
import { createError } from 'h3'

export default defineEventHandler(async (H3Event) => {
  const params = await useParams(H3Event) as any
  const updates = params.sections

  const account = await requirePermission(H3Event as any, 'section', 'edit')

  if (!Array.isArray(updates) || !updates.length) {
    throw createError({ statusCode: 400, statusMessage: 'No sections to reorder' })
  }

  const updatedSections: Section[] = []
  for (const update of updates) {
    if (!update?._id || typeof update.weight !== 'number' || !Number.isFinite(update.weight)) {
      throw createError({ statusCode: 400, statusMessage: 'Invalid section order' })
    }
    const section = await findOne<Section>('sections', { _id: update._id })
    if (!section) throw createError({ statusCode: 404, statusMessage: 'Section not found' })
    ;(section as any).weight = update.weight
    const updated = await updateOne<Section>('sections', section as any)
    updatedSections.push((updated || section) as Section)
  }

  await writeLog({
    account,
    entity: 'section',
    action: 'edit',
    data: { count: updatedSections.length },
    pattern: 'reordered {count} sections',
  })

  return { success: true, sections: updatedSections }
})
