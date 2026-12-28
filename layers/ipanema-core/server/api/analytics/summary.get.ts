import type { Booking, Hall } from '#types'
import { requireAccountBusiness } from '../../utils/businessContext'
import { buildAnalyticsSummary } from '../../utils/analyticsService'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { dayjs, tzOf } from '../../utils/time'
import { sid } from '../../utils/ids'

/**
 * Сводка за период (ТЗ 3.6.4): выручка, загрузка, разрезы по дням, часам,
 * залам и клиентам. По умолчанию — текущий месяц.
 */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const businessId = sid(business._id) as string
  const query = getQuery(event)
  const tz = tzOf(business)

  const from = query.from
    ? dayjs.tz(String(query.from), tz).startOf('day').toISOString()
    : dayjs.tz(dayjs().tz(tz).startOf('month').format('YYYY-MM-DD'), tz).startOf('day').toISOString()
  const to = query.to
    ? dayjs.tz(String(query.to), tz).add(1, 'day').startOf('day').toISOString()
    : dayjs(from).add(1, 'month').toISOString()

  const [halls, bookings] = await Promise.all([
    db.collection('halls').find({ businessId, status: { $ne: 'removed' } }).toArray() as unknown as Promise<Hall[]>,
    db.collection('bookings').find({
      businessId,
      startsAt: { $lt: to },
      endsAt: { $gt: from },
    }).toArray() as unknown as Promise<Booking[]>,
  ])

  return buildAnalyticsSummary({ business, halls, bookings, from, to })
})
