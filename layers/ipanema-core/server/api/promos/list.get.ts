import { requireAccountBusiness } from '../../utils/businessContext'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { sid } from '../../utils/ids'

/** Промокоды бизнеса (ТЗ 3.6.1). */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const promos = await db.collection('promocodes')
    .find({ businessId: sid(business._id) })
    .sort({ createdAt: -1 })
    .toArray()

  return {
    promos: promos.map(promo => ({
      _id: sid(promo._id),
      code: promo.code,
      kind: promo.kind,
      value: Number(promo.value || 0),
      hallIds: (promo.hallIds || []).map(String),
      minDurationMinutes: promo.minDurationMinutes ?? null,
      maxDiscount: promo.maxDiscount ?? null,
      validFrom: promo.validFrom || null,
      validUntil: promo.validUntil || null,
      maxUses: promo.maxUses ?? null,
      usedCount: Number(promo.usedCount || 0),
      status: promo.status,
    })),
  }
})
