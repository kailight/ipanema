import { ObjectId } from 'mongodb'
import { requireAccountBusiness } from '../../utils/businessContext'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { fail } from '../../utils/errors'
import { sid } from '../../utils/ids'

/**
 * Удаление зала. Физически удаляем только зал без броней; иначе архивируем —
 * история броней и аналитика по залу должны остаться.
 */
export default defineIpnHandler(async (event) => {
  const { business } = await requireAccountBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  if (!params?.id) fail('VALIDATION', { field: 'id', message: 'Не указан зал' })
  const hallId = String(params.id)

  const hall = await db.collection('halls').findOne({ _id: new ObjectId(hallId), businessId })
  if (!hall) fail('VALIDATION', { field: 'id', message: 'Зал не найден' })

  const upcoming = await db.collection('bookings').countDocuments({
    businessId,
    hallId,
    status: { $nin: ['cancelled', 'completed', 'no_show'] },
    endsAt: { $gte: new Date().toISOString() },
  })

  if (upcoming) {
    await db.collection('halls').updateOne({ _id: hall._id }, { $set: { status: 'archived', onlineBooking: false } })
    return { archived: true, reason: `У зала ${upcoming} будущих броней` }
  }

  await db.collection('halls').deleteOne({ _id: hall._id })
  await db.collection('tariffs').deleteMany({ businessId, hallId })
  await db.collection('bookingSlots').deleteMany({ businessId, hallId })
  // Серии зала: зала больше нет, и ссылаться им не на что. Физически удаляем
  // вместе с залом; прошлые брони серии остаются в истории.
  await db.collection('bookingSeries').deleteMany({ businessId, hallId })
  return { deleted: true }
})
