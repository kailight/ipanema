import type { BookingSeries, SeriesConflict } from '#types'
import { requireAccountBusiness } from '../../utils/businessContext'
import { requireBusinessHall, createBooking, tariffsForHall } from '../../utils/bookingService'
import { seriesOccurrences } from '../../utils/series'
import { db } from '../../../../eve-core/server/utils/mongo/!connect'
import { DomainError, fail } from '../../utils/errors'
import { cleanText, isValidPhone, normalizePhone, nowIso, sid } from '../../utils/ids'
import { enqueueBookingEvent } from '../../utils/webhookQueue'

/**
 * Создание регулярной серии (ТЗ 3.6.2).
 *
 * Серия разворачивается в конкретные брони: каждая занимает слоты тем же
 * путём, что и обычная бронь, поэтому пересечения ловит уникальный индекс, а не
 * «умная» проверка календаря. Даты, которые не удалось занять (зал занят, вне
 * рабочих часов), собираются в `conflicts` и возвращаются пользователю — серия
 * остаётся созданной на все свободные даты.
 */
export default defineIpnHandler(async (event) => {
  const { business, account } = await requireAccountBusiness(event)
  const params = await useParams(event)
  const businessId = sid(business._id) as string

  if (!params?.hallId) fail('VALIDATION', { field: 'hallId', message: 'Выберите зал' })
  const hall = await requireBusinessHall(business, params.hallId)

  const weekdays = Array.isArray(params?.weekdays)
    ? [...new Set(params.weekdays.map(Number).filter(day => day >= 0 && day <= 6))].sort()
    : []
  if (!weekdays.length) fail('VALIDATION', { field: 'weekdays', message: 'Выберите дни недели' })

  const timeFrom = String(params?.timeFrom || '').slice(0, 5)
  if (!/^\d{2}:\d{2}$/.test(timeFrom)) fail('VALIDATION', { field: 'timeFrom', message: 'Укажите время начала' })

  const durationMinutes = Math.max(15, Number(params?.durationMinutes) || 60)
  const dateFrom = String(params?.dateFrom || '').slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) fail('VALIDATION', { field: 'dateFrom', message: 'Укажите дату начала' })

  const series: BookingSeries = {
    businessId,
    hallId: sid(hall._id) as string,
    name: cleanText(params?.name, 120),
    weekdays,
    timeFrom,
    durationMinutes,
    dateFrom,
    dateUntil: /^\d{4}-\d{2}-\d{2}$/.test(String(params?.dateUntil || '')) ? String(params.dateUntil) : undefined,
    untilCount: params?.untilCount ? Math.max(1, Number(params.untilCount)) : undefined,
    status: 'active',
    createdBy: sid(account._id),
    generatedCount: 0,
    conflicts: [],
    createdAt: nowIso(),
  }

  const phone = normalizePhone(params?.clientPhone)
  if (params?.clientPhone && !isValidPhone(phone)) {
    fail('VALIDATION', { field: 'clientPhone', message: 'Некорректный телефон' })
  }

  const insertedSeries = await db.collection('bookingSeries').insertOne(series as any)
  series._id = sid(insertedSeries.insertedId) as string

  const occurrences = seriesOccurrences(series, business)
  if (!occurrences.length) fail('VALIDATION', { field: 'weekdays', message: 'В выбранные дни нет ни одной даты' })

  const tariffs = await tariffsForHall(businessId, sid(hall._id) as string)
  const conflicts: SeriesConflict[] = []
  let generated = 0
  let lastBooking: any = null

  for (const occurrence of occurrences) {
    try {
      const { booking } = await createBooking({
        business,
        hall,
        startsAt: occurrence.startsAt,
        endsAt: occurrence.endsAt,
        source: 'recurring',
        seriesId: series._id,
        clientName: cleanText(params?.clientName, 120),
        clientPhone: phone,
        comment: cleanText(params?.comment, 500),
        createdBy: sid(account._id),
        withAlternatives: false,
        // Каждую бронь серии не объявляем: ниже уходит одно агрегирующее событие,
        // чтобы внешняя система не получала десятки уведомлений (ТЗ 3.5).
        skipEvents: true,
      })
      generated += 1
      lastBooking = booking
    } catch (error) {
      if (error instanceof DomainError) {
        conflicts.push({ date: occurrence.dateKey, reason: error.message })
        continue
      }
      throw error
    }
  }

  await db.collection('bookingSeries').updateOne(
    { _id: insertedSeries.insertedId },
    { $set: { generatedCount: generated, conflicts } },
  )

  if (lastBooking) {
    // Одно агрегирующее событие на серию: ключ идемпотентности — по серии и числу
    // созданных пар, а не по брони (иначе `enqueueBookingEvent` построил бы ключ
    // от брони и повторно объявил бы её создание).
    await enqueueBookingEvent(business, 'booking.created', lastBooking, `evt_series_${series._id}_${generated}`)
  }

  return {
    series: { ...series, generatedCount: generated, conflicts },
    generated,
    conflicts,
    tariffsUsed: tariffs.length,
  }
})
