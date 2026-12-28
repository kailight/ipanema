import { ObjectId } from 'mongodb'
import type { Hall, WorkingHours } from '#types'
import { requireAccountBusiness } from '../../utils/businessContext'
import { hallSummary } from '../../utils/dto'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { fail } from '../../utils/errors'
import { cleanText, nowIso, sid } from '../../utils/ids'

/** Рабочие часы: одна запись на день недели, 0 — воскресенье. */
function normalizeWorkingHours(input: any): WorkingHours[] {
  const list = Array.isArray(input) ? input : []
  const byDay = new Map<number, WorkingHours>()
  for (const item of list) {
    const weekday = Number(item?.weekday)
    if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) continue
    const from = String(item?.from || '').slice(0, 5)
    const to = String(item?.to || '').slice(0, 5)
    if (!/^\d{2}:\d{2}$/.test(from) || !/^\d{2}:\d{2}$/.test(to)) continue
    byDay.set(weekday, { weekday, from, to })
  }
  return [...byDay.values()].sort((a, b) => a.weekday - b.weekday)
}

/**
 * Создание и правка зала (ТЗ 3.2). Зал — единица аренды: у него свои рабочие
 * часы и шаг сетки, своё правило онлайн-доступа и свой цвет в календаре.
 */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  const name = cleanText(params?.name, 120)
  if (name.length < 2) fail('VALIDATION', { field: 'name', message: 'Укажите название зала' })

  const workingHours = normalizeWorkingHours(params?.workingHours)
  if (!workingHours.length) fail('VALIDATION', { field: 'workingHours', message: 'Задайте рабочие часы хотя бы на один день' })

  const step = [15, 30, 60].includes(Number(params?.slotStepMinutes))
    ? Number(params.slotStepMinutes)
    : null

  const doc: Partial<Hall> & Record<string, any> = {
    businessId,
    locationId: sid(params?.locationId),
    name,
    capacity: params?.capacity === '' || params?.capacity === undefined || params?.capacity === null
      ? null
      : Math.max(0, Number(params.capacity) || 0),
    areaM2: params?.areaM2 === '' || params?.areaM2 === undefined || params?.areaM2 === null
      ? null
      : Math.max(0, Number(params.areaM2) || 0),
    description: cleanText(params?.description, 400),
    color: cleanText(params?.color, 32) || '#ff783c',
    status: params?.status === 'archived' ? 'archived' : 'active',
    workingHours,
    slotStepMinutes: step,
    onlineBooking: params?.onlineBooking !== false,
    updatedAt: nowIso(),
  }

  if (params?.id) {
    const hall = await db.collection('halls').findOne({ _id: new ObjectId(String(params.id)), businessId })
    if (!hall) fail('VALIDATION', { field: 'id', message: 'Зал не найден' })
    await db.collection('halls').updateOne({ _id: hall._id }, { $set: doc })
    return { hall: hallSummary({ ...hall, ...doc }), saved: true }
  }

  doc.createdAt = nowIso()
  const inserted = await db.collection('halls').insertOne(doc as any)
  return { hall: hallSummary({ ...doc, _id: sid(inserted.insertedId) }), saved: true }
})
