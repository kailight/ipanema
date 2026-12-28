import type { Hall } from '#types'
import { requireApiBusiness } from '../../utils/apiTokens'
import { availabilityWindows, daySlotRange, hallBusyRanges } from '../../utils/availability'
import { tariffsForHall } from '../../utils/bookingService'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { fail } from '../../utils/errors'
import { sid } from '../../utils/ids'

/** Свободные окна по токену (ТЗ 3.5) — тот же расчёт, что на витрине. */
export default defineIpnHandler(async (event) => {
  const { business } = await requireApiBusiness(event)
  const businessId = sid(business._id) as string
  const query = getQuery(event)

  const date = String(query.date || '').slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail('VALIDATION', { field: 'date', message: 'Укажите дату' })

  const halls = await db.collection('halls').find({ businessId, status: 'active' }).toArray() as unknown as Hall[]
  const selected = query.hallId ? halls.filter(hall => sid(hall._id) === String(query.hallId)) : halls
  const { from, to } = daySlotRange(business, date)
  const durationMinutes = query.durationMinutes ? Math.max(15, Number(query.durationMinutes)) : undefined

  const result = []
  for (const hall of selected) {
    const hallId = sid(hall._id) as string
    const [busy, tariffs] = await Promise.all([
      hallBusyRanges(businessId, hallId, from, to),
      tariffsForHall(businessId, hallId),
    ])
    result.push({
      hallId,
      name: hall.name,
      windows: availabilityWindows({ business, hall, tariffs, from, to, busy, durationMinutes }),
    })
  }

  return { date, halls: result }
})
