import type { Hall } from '#types'
import { ObjectId } from 'mongodb'
import { requirePublicBusiness } from '../../utils/businessContext'
import { availabilityWindows, daySlotRange, hallBusyRanges } from '../../utils/availability'
import { tariffsForHall } from '../../utils/bookingService'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { fail } from '../../utils/errors'
import { sid } from '../../utils/ids'

/**
 * Свободные окна с ценой на один день (ТЗ 3.4). Так клиент видит не «есть/нет»,
 * а конкретные варианты: время начала, длительность и стоимость.
 */
export default defineIpnHandler(async (event) => {
  const business = await requirePublicBusiness(event)
  const businessId = sid(business._id) as string
  const query = getQuery(event)

  const date = String(query.date || '').slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    fail('VALIDATION', { field: 'date', message: 'Укажите дату в формате ГГГГ-ММ-ДД' })
  }
  const durationMinutes = query.durationMinutes ? Math.max(15, Number(query.durationMinutes)) : undefined

  const filter: Record<string, any> = { businessId, status: 'active', onlineBooking: true }
  if (query.hallId) filter._id = toObjectId(query.hallId)

  const halls = await db.collection('halls').find(filter).sort({ name: 1 }).toArray() as unknown as Hall[]
  if (!halls.length) return { date, halls: [] }

  const { from, to } = daySlotRange(business, date)
  const result = []

  for (const hall of halls) {
    const hallId = sid(hall._id) as string
    const [busy, tariffs] = await Promise.all([
      hallBusyRanges(businessId, hallId, from, to),
      tariffsForHall(businessId, hallId),
    ])

    const windows = availabilityWindows({
      business,
      hall,
      tariffs,
      from,
      to,
      busy,
      durationMinutes,
    })

    result.push({
      hallId,
      name: hall.name,
      color: hall.color || null,
      capacity: hall.capacity ?? null,
      areaM2: hall.areaM2 ?? null,
      workingHours: hall.workingHours || [],
      slotStepMinutes: hall.slotStepMinutes ?? business.bookingSettings?.slotStepMinutes ?? 30,
      windows,
    })
  }

  return { date, halls: result }
})

function toObjectId(value: any) {
  return new ObjectId(String(value))
}
