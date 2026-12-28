import { createError, getRouterParam, type H3Event } from 'h3'

export default defineEventHandler(async (event: H3Event) => {
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Module id is missing' })
  const module = await getEveModuleForApp(id)
  if (!module) throw createError({ statusCode: 404, statusMessage: 'Module not found' })
  return { module }
})
