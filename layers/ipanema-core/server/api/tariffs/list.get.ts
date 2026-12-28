import { requireAccountBusiness } from '../../utils/businessContext'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { sid } from '../../utils/ids'

/**
 * Тарифная сетка (ТЗ 3.3). Отдаются и общие правила бизнеса (`hallId: null`),
 * и правила конкретного зала — их вместе применяет расчёт цены.
 */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const tariffs = await db.collection('tariffs')
    .find({ businessId: sid(business._id) })
    .sort({ priority: -1, timeFrom: 1 })
    .toArray()

  return {
    tariffs: tariffs.map(tariff => ({
      _id: sid(tariff._id),
      hallId: sid(tariff.hallId),
      name: tariff.name,
      priority: Number(tariff.priority || 0),
      daysOfWeek: (tariff.daysOfWeek || []).map(Number),
      timeFrom: tariff.timeFrom,
      timeTo: tariff.timeTo,
      pricePerHour: Number(tariff.pricePerHour || 0),
      minDurationMinutes: tariff.minDurationMinutes ?? null,
      validFrom: tariff.validFrom || null,
      validTo: tariff.validTo || null,
    })),
  }
})
