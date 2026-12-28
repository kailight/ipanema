import { ObjectId } from 'mongodb'
import { requireAccountBusiness } from '../../utils/businessContext'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { fail } from '../../utils/errors'
import { cleanText, nowIso, sid, stringList } from '../../utils/ids'

/**
 * Создание и правка промокода. Код хранится в верхнем регистре, поэтому
 * `dance10` и `DANCE10` — один и тот же промокод (индекс без учёта регистра).
 */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  const code = cleanText(params?.code, 40).toUpperCase().replace(/\s+/g, '')
  if (code.length < 3) fail('VALIDATION', { field: 'code', message: 'Код не короче трёх символов' })

  const kind = params?.kind === 'fixed' ? 'fixed' : 'percent'
  const value = Number(params?.value)
  if (!Number.isFinite(value) || value <= 0) fail('VALIDATION', { field: 'value', message: 'Укажите размер скидки' })
  if (kind === 'percent' && value > 100) fail('VALIDATION', { field: 'value', message: 'Процент не больше 100' })

  const doc: Record<string, any> = {
    businessId,
    code,
    kind,
    value,
    hallIds: stringList(params?.hallIds),
    minDurationMinutes: params?.minDurationMinutes ? Number(params.minDurationMinutes) : null,
    maxDiscount: params?.maxDiscount ? Number(params.maxDiscount) : null,
    validFrom: cleanText(params?.validFrom, 24) || null,
    validUntil: cleanText(params?.validUntil, 24) || null,
    maxUses: params?.maxUses ? Number(params.maxUses) : null,
    status: params?.status === 'disabled' ? 'disabled' : 'active',
    updatedAt: nowIso(),
  }

  if (params?.id) {
    const promo = await db.collection('promocodes').findOne({ _id: new ObjectId(String(params.id)), businessId })
    if (!promo) fail('VALIDATION', { field: 'id', message: 'Промокод не найден' })
    await db.collection('promocodes').updateOne({ _id: promo._id }, { $set: doc })
    return { promo: { _id: String(params.id), ...doc, usedCount: promo.usedCount || 0 }, saved: true }
  }

  const taken = await db.collection('promocodes').findOne({ businessId, code })
  if (taken) fail('VALIDATION', { field: 'code', message: 'Такой код уже есть' })

  doc.usedCount = 0
  doc.createdAt = nowIso()
  const inserted = await db.collection('promocodes').insertOne(doc)
  return { promo: { _id: sid(inserted.insertedId), ...doc }, saved: true }
})
