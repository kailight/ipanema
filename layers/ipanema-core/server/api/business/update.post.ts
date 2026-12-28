import { clearBusinessCache, requireBusinessOwner } from '../../utils/businessContext'
import { publicBusiness } from '../../utils/dto'
import { normalizeSlug, isValidSlug } from '../../utils/slug'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { fail } from '../../utils/errors'
import { cleanEmail, cleanText, nowIso, sid } from '../../utils/ids'

/**
 * Настройки бизнеса (ТЗ 3.2). Менять их может только владелец: адрес влияет на
 * публичную ссылку, а таймзона и валюта — на расчёт всех броней.
 */
export default defineIpnHandler(async (event) => {
  const { business } = await requireBusinessOwner(event)
  const params = await useParams(event)
  const patch: Record<string, any> = {}
  const slug = sid(business._id) as string

  if (params.name !== undefined) {
    const name = cleanText(params.name, 120)
    if (name.length < 2) fail('VALIDATION', { field: 'name', message: 'Укажите название' })
    patch.name = name
  }
  if (params.slug !== undefined) {
    const next = normalizeSlug(params.slug)
    if (!isValidSlug(next)) fail('SLUG_RESERVED', { slug: next })
    if (next !== business.slug) {
      const taken = await db.collection('businesses').findOne({ slug: next })
      if (taken) fail('SLUG_TAKEN', { slug: next })
      patch.slug = next
    }
  }
  if (params.timezone !== undefined) patch.timezone = cleanText(params.timezone, 60) || business.timezone
  if (params.currency !== undefined) patch.currency = cleanText(params.currency, 8) || business.currency
  if (params.defaultPricePerHour !== undefined) patch.defaultPricePerHour = Math.max(0, Number(params.defaultPricePerHour) || 0)

  if (params.contacts !== undefined) {
    patch.contacts = {
      phone: cleanText(params.contacts?.phone, 40),
      email: cleanEmail(params.contacts?.email),
      address: cleanText(params.contacts?.address, 200),
    }
  }

  if (params.bookingSettings !== undefined) {
    const settings = params.bookingSettings || {}
    const min = Math.max(15, Number(settings.minDurationMinutes) || 60)
    const max = Math.max(min, Number(settings.maxDurationMinutes) || 480)
    patch.bookingSettings = {
      minDurationMinutes: min,
      maxDurationMinutes: max,
      slotStepMinutes: [15, 30, 60].includes(Number(settings.slotStepMinutes)) ? Number(settings.slotStepMinutes) : 30,
      bufferMinutes: Math.max(0, Number(settings.bufferMinutes) || 0),
      autoConfirm: settings.autoConfirm !== false,
      cancelBeforeHours: Math.max(0, Number(settings.cancelBeforeHours) || 0),
    }
  }

  if (!Object.keys(patch).length) fail('VALIDATION', { message: 'Нет полей для сохранения' })

  patch.updatedAt = nowIso()
  await db.collection('businesses').updateOne({ _id: business._id }, { $set: patch })
  clearBusinessCache(business.slug)
  if (patch.slug) clearBusinessCache(patch.slug)

  return { business: publicBusiness({ ...business, ...patch }), saved: true }
})
