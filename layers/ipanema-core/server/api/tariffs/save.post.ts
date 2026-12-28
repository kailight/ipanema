import { ObjectId } from 'mongodb'
import { requireAccountBusiness } from '../../utils/businessContext'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { fail } from '../../utils/errors'
import { cleanText, nowIso, sid } from '../../utils/ids'

/**
 * Создание и правка тарифного правила. `pricePerHour` — цена часа внутри окна
 * `timeFrom`–`timeTo` для выбранных дней недели; пустой список дней или
 * `hallId` означает «все дни» / «все залы».
 */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  const name = cleanText(params?.name, 80)
  if (name.length < 2) fail('VALIDATION', { field: 'name', message: 'Укажите название тарифа' })

  const timeFrom = String(params?.timeFrom || '').slice(0, 5)
  const timeTo = String(params?.timeTo || '').slice(0, 5)
  if (!/^\d{2}:\d{2}$/.test(timeFrom) || !/^\d{2}:\d{2}$/.test(timeTo)) {
    fail('VALIDATION', { field: 'timeFrom', message: 'Задайте интервал в формате HH:mm' })
  }

  const pricePerHour = Number(params?.pricePerHour)
  if (!Number.isFinite(pricePerHour) || pricePerHour < 0) {
    fail('VALIDATION', { field: 'pricePerHour', message: 'Укажите цену часа' })
  }

  const daysOfWeek = Array.isArray(params?.daysOfWeek)
    ? [...new Set(params.daysOfWeek.map(Number).filter(day => day >= 0 && day <= 6))].sort()
    : []

  const doc: Record<string, any> = {
    businessId,
    hallId: sid(params?.hallId),
    name,
    priority: Number(params?.priority) || 0,
    daysOfWeek,
    timeFrom,
    timeTo,
    pricePerHour,
    minDurationMinutes: params?.minDurationMinutes ? Number(params.minDurationMinutes) : null,
    validFrom: cleanText(params?.validFrom, 10) || null,
    validTo: cleanText(params?.validTo, 10) || null,
    updatedAt: nowIso(),
  }

  if (params?.id) {
    const tariff = await db.collection('tariffs').findOne({ _id: new ObjectId(String(params.id)), businessId })
    if (!tariff) fail('VALIDATION', { field: 'id', message: 'Тариф не найден' })
    await db.collection('tariffs').updateOne({ _id: tariff._id }, { $set: doc })
    return { tariff: { _id: String(params.id), ...doc }, saved: true }
  }

  doc.createdAt = nowIso()
  const inserted = await db.collection('tariffs').insertOne(doc)
  return { tariff: { _id: sid(inserted.insertedId), ...doc }, saved: true }
})
