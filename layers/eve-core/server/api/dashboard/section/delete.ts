import type { Section, H3Event } from '#eve-core/shared/types'
import { createError } from 'h3'

export default defineEventHandler(async (event: H3Event) => {
  const account = await requirePermission(event, 'section', 'delete')
  const params = await useParams(event) as any

  if (!params._id) {
    throw createError({ statusCode: 400, statusMessage: '_id is missing' })
  }

  const section = await findOne<Section>('sections', { _id: params._id })
  if (!section) {
    throw createError({ statusCode: 404, statusMessage: 'Section not found' })
  }

  await deleteOne('sections', { _id: params._id })

  await writeLog({
    account,
    entity: 'section',
    action: 'delete',
    data: { id: params._id, section: section.id, Source: section.Source },
    pattern: 'deleted the section {section}',
  })

  return { success: true }
})
