import type { BookingSeries } from '#types'
import { requireAccountBusiness } from '../../utils/businessContext'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { sid } from '../../utils/ids'

/** Регулярные серии броней (ТЗ 3.6.2) с числом созданных пар и конфликтами. */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const series = await db.collection('bookingSeries')
    .find({ businessId: sid(business._id) })
    .sort({ createdAt: -1 })
    .toArray() as unknown as BookingSeries[]

  return {
    series: series.map(item => ({
      _id: sid(item._id),
      hallId: sid(item.hallId),
      name: item.name || '',
      weekdays: (item.weekdays || []).map(Number),
      timeFrom: item.timeFrom,
      durationMinutes: Number(item.durationMinutes || 0),
      dateFrom: item.dateFrom,
      dateUntil: item.dateUntil || null,
      untilCount: item.untilCount ?? null,
      status: item.status,
      generatedCount: Number(item.generatedCount || 0),
      conflicts: item.conflicts || [],
      createdAt: item.createdAt,
    })),
  }
})
