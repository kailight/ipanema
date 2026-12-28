import type { Section } from '#eve-core/shared/types'

export default defineEventHandler( async (H3Event:H3Event) => {

  const params = await useParams(H3Event)

  const sections = await findMany<Section>('sections')

  return sections

})