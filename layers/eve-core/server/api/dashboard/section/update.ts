import type { Section, H3Event } from "#eve-core/shared/types";
import { createError } from 'h3'

export default defineEventHandler(async (H3Event: H3Event) => {
  const params = await useParams(H3Event) as any
  const section = params.section

  if (!section?._id) {
    throw createError({ statusCode: 400, statusMessage: 'No section._id' })
  }

  const account = await requirePermission(H3Event, 'section', 'edit')

  const existing = await findOne<Section>('sections', { _id: section._id })
  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'Section not found' })
  }

  const nextSection: any = { ...existing }
  if ((existing as any).readOnly) {
    if (typeof section.enabled === 'boolean') nextSection.enabled = section.enabled
  } else {
    Object.assign(nextSection, section)
  }

  const updated = await updateOne<Section>('sections', nextSection)

  await writeLog({
    account,
    entity: 'section',
    action: 'edit',
    data: { id: section._id, section: existing.id, Source: existing.Source },
    pattern: 'edited the section {section}',
  })

  return { success: true, section: updated || nextSection }
})

