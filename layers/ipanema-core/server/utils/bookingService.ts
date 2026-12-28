import { randomUUID } from 'node:crypto'
import { ObjectId } from 'mongodb'
import type {
  Booking,
  BookingStatus,
  BookingSource,
  Business,
  BusinessClient,
  Hall,
  PromoCode,
  Tariff,
} from '#types'
import { ALLOWED_STATUS_TRANSITIONS } from '#types'
import { db } from '../../../eve-core/server/utils/mongo/!connect'
import { fail } from './errors'
import { calculatePrice } from './pricing'
import {
  alternativeSlots,
  assertBookingWindow,
  assertDuration,
  assertWithinWorkingHours,
  slotStepMinutes,
  slotStarts,
} from './slots'
import { minutesBetween } from './time'
import { cleanText, nowIso, sid } from './ids'
import { hallBusyRanges } from './availability'
import { enqueueBookingEvent } from './webhookQueue'

/**
 * Ядро бронирования: создание, перенос, смена статуса и оплаты.
 *
 * Ключевой инвариант — одна бронь на интервал зала. Его держит не проверка
 * «свободно/занято» (между проверкой и записью всегда есть окно), а уникальный
 * индекс `bookingSlots { hallId, slotStart }`: попытка занять те же слоты
 * дважды падает на уровне Mongo. Поэтому запись идёт в порядке «бронь → слоты»
 * с откатом брони при конфликте (docs/data-model.md).
 *
 * Событие для внешних систем ставится в очередь в той же операции, что и
 * изменение (ТЗ 3.5).
 */

export interface BookingDraft {
  business: Business
  hall: Hall
  startsAt: string
  endsAt: string
  source: BookingSource
  clientName?: string
  clientPhone?: string
  clientId?: string | null
  comment?: string
  promoCode?: string | null
  status?: BookingStatus
  paymentStatus?: Booking['paymentStatus']
  paidAmount?: number
  seriesId?: string | null
  externalId?: string
  idempotencyKey?: string
  createdBy?: string | null
  /** Не выдавать подсказку с альтернативными окнами (для серий). */
  withAlternatives?: boolean
  /** Не ставить событие на эту бронь: серия сама шлёт одно агрегирующее. */
  skipEvents?: boolean
}

export interface BookingResult {
  booking: Booking
  replay: boolean
}

export async function requireBusinessHall(business: Business, hallId: any): Promise<Hall> {
  const businessId = sid(business._id) as string
  let hall: Hall | null = null
  try {
    hall = await db.collection('halls').findOne({ _id: toObjectId(hallId), businessId }) as unknown as Hall | null
  } catch {
    hall = null
  }
  if (!hall) fail('VALIDATION', { field: 'hallId', message: 'Зал не найден' })
  return hall as Hall
}

/** `halls._id` — ObjectId, доменные ссылки — строки: приводим на границе. */
function toObjectId(value: any): any {
  if (value instanceof ObjectId) return value
  return new ObjectId(String(value))
}

/** Тарифы, применимые к залу: общие бизнеса и правила самого зала. */
export async function tariffsForHall(businessId: string, hallId: string): Promise<Tariff[]> {
  const tariffs = await db.collection('tariffs').find({
    businessId: String(businessId),
    $or: [{ hallId: null }, { hallId: { $exists: false } }, { hallId: String(hallId) }],
  }).toArray() as unknown as Tariff[]
  return tariffs
}

/** Промокод по коду без учёта регистра. */
export async function findPromoCode(businessId: string, code: string): Promise<PromoCode | null> {
  const clean = cleanText(code, 40)
  if (!clean) return null
  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return await db.collection('promocodes').findOne({
    businessId: String(businessId),
    code: { $regex: `^${escaped}$`, $options: 'i' },
  }) as unknown as PromoCode | null
}

/** Клиент кабинета: одна карточка на телефон и одна на аккаунт в рамках бизнеса. */
export async function findOrCreateClient(params: {
  businessId: string
  phone: string
  name?: string
  accountId?: string | null
  createdBy?: string | null
}): Promise<BusinessClient> {
  const { businessId, phone } = params
  const accountId = params.accountId ? String(params.accountId) : null

  const existing = await db.collection('businessClients').findOne({ businessId, phone }) as unknown as BusinessClient | null
  if (existing) {
    const patch: Record<string, any> = {}
    if (params.name && !existing.name) patch.name = cleanText(params.name, 120)
    if (accountId && !existing.accountId) patch.accountId = accountId
    if (Object.keys(patch).length) {
      try {
        await db.collection('businessClients').updateOne({ _id: existing._id }, { $set: patch })
        Object.assign(existing, patch)
      } catch (error: any) {
        // Аккаунт уже связан с другой карточкой (уникальный индекс
        // `business_account`) — связь не навязываем, карточку оставляем как есть.
        if (error?.code !== 11000) throw error
      }
    }
    return existing
  }

  // Один аккаунт — одна карточка в бизнесе. Если вошедший гость бронирует на
  // другой телефон (например, для знакомого), переиспользуем его карточку: иначе
  // вставка упала бы на уникальном индексе `{ businessId, accountId }`, и клиент
  // получил бы 500 вместо брони или 409 «время занято».
  if (accountId) {
    const byAccount = await db.collection('businessClients').findOne({ businessId, accountId }) as unknown as BusinessClient | null
    if (byAccount) return byAccount
  }

  const doc: BusinessClient = {
    businessId,
    phone,
    name: cleanText(params.name, 120),
    note: '',
    tags: [],
    visitsCount: 0,
    createdAt: nowIso(),
    createdBy: params.createdBy ? String(params.createdBy) : null,
  }
  // `accountId` пишем только когда он есть: уникальный индекс
  // `{ businessId, accountId }` не должен считать `null` значением ключа.
  if (accountId) doc.accountId = accountId
  try {
    const result = await db.collection('businessClients').insertOne(doc as any)
    return { ...doc, _id: sid(result.insertedId) as string }
  } catch (error: any) {
    // Гонка: параллельный запрос успел завести карточку. Возвращаем её.
    if (error?.code !== 11000) throw error
    const raced = accountId
      ? await db.collection('businessClients').findOne({ businessId, accountId }) as unknown as BusinessClient | null
      : null
    const fallback = raced || await db.collection('businessClients').findOne({ businessId, phone }) as unknown as BusinessClient | null
    if (fallback) return fallback
    throw error
  }
}

async function releaseSlots(bookingId: string): Promise<void> {
  await db.collection('bookingSlots').deleteMany({ bookingId: String(bookingId) })
}

async function claimSlots(params: {
  businessId: string
  hallId: string
  bookingId: string
  startsAt: string
  endsAt: string
  stepMinutes: number
}): Promise<{ ok: boolean }> {
  const { businessId, hallId, bookingId, startsAt, endsAt, stepMinutes } = params
  const slots = slotStarts(startsAt, endsAt, stepMinutes).map(slotStart => ({
    businessId,
    hallId,
    slotStart,
    bookingId,
  }))
  if (!slots.length) return { ok: true }

  try {
    await db.collection('bookingSlots').insertMany(slots, { ordered: true })
    return { ok: true }
  } catch (error: any) {
    if (error?.code === 11000) return { ok: false }
    throw error
  }
}

function priceOf(business: Business, hall: Hall, tariffs: Tariff[], startsAt: string, endsAt: string, promo: PromoCode | null) {
  return calculatePrice({ business, hall, tariffs, startsAt, endsAt, promo })
}

/**
 * Создаёт бронь. Порядок: идемпотентность → проверки окна → цена → бронь →
 * слоты (уникальный индекс) → клиент → счётчик промокода → событие.
 */
export async function createBooking(draft: BookingDraft): Promise<BookingResult> {
  const { business, hall, startsAt, endsAt, source } = draft
  const businessId = sid(business._id) as string
  const hallId = sid(hall._id) as string
  const now = nowIso()

  if (draft.idempotencyKey) {
    // Ключ ищем в рамках бизнеса: иначе повтор чужого ключа вернул бы клиенту
    // бронь другого арендатора (docs/api.md, «Идемпотентность»).
    const existing = await db.collection('bookings').findOne({ businessId, idempotencyKey: draft.idempotencyKey }) as unknown as Booking | null
    if (existing) return { booking: existing, replay: true }
  }

  const step = slotStepMinutes(business, hall)
  const duration = minutesBetween(startsAt, endsAt)

  assertBookingWindow(business, hall, startsAt, endsAt, now)
  assertDuration(business, hall, duration)

  if (source === 'client' || source === 'api') {
    if (hall.status !== 'active') fail('HALL_ARCHIVED')
    if (!hall.onlineBooking) fail('HALL_NOT_ONLINE')
  }

  const tariffs = await tariffsForHall(businessId, hallId)
  const promo = draft.promoCode ? await findPromoCode(businessId, draft.promoCode) : null
  const { price, discount, promoCode } = priceOf(business, hall, tariffs, startsAt, endsAt, promo)

  const status: BookingStatus = draft.status
    || (source === 'admin' ? 'confirmed' : business?.bookingSettings?.autoConfirm ? 'confirmed' : 'new')

  const booking: Booking = {
    businessId,
    hallId,
    locationId: sid(hall.locationId),
    startsAt,
    endsAt,
    durationMinutes: duration,
    clientId: draft.clientId ? String(draft.clientId) : null,
    clientName: cleanText(draft.clientName, 120),
    clientPhone: draft.clientPhone || '',
    status,
    source,
    price,
    paymentStatus: draft.paymentStatus || 'unpaid',
    paidAmount: Number(draft.paidAmount || 0),
    promo: promo && promoCode ? { code: String(promo.code), discount } : null,
    seriesId: draft.seriesId ? String(draft.seriesId) : null,
    comment: cleanText(draft.comment, 500),
    createdBy: draft.createdBy ? String(draft.createdBy) : null,
    externalId: draft.externalId || '',
    idempotencyKey: draft.idempotencyKey || `book_${randomUUID().replace(/-/g, '').slice(0, 24)}`,
    history: [{ at: now, by: draft.createdBy ? String(draft.createdBy) : null, action: 'created', payload: { status, source } }],
    createdAt: now,
    updatedAt: now,
  }

  const inserted = await db.collection('bookings').insertOne(booking as any)
  const bookingId = sid(inserted.insertedId) as string
  booking._id = bookingId

  const claimed = await claimSlots({ businessId, hallId, bookingId, startsAt, endsAt, stepMinutes: step })
  if (!claimed.ok) {
    await db.collection('bookings').deleteOne({ _id: inserted.insertedId })
    const busy = await hallBusyRanges(businessId, hallId, startsAt, endsAt, { ignoreBookingId: bookingId })
    const alternatives = draft.withAlternatives === false
      ? []
      : alternativeSlots({
        business,
        hall,
        date: startsAt.slice(0, 10),
        durationMinutes: duration,
        busy,
      })
    fail('HALL_BUSY', { alternatives })
  }

  if (promo && promoCode) {
    await db.collection('promocodes').updateOne({ _id: (promo as any)._id }, { $inc: { usedCount: 1 } })
  }

  if (!draft.skipEvents) {
    await enqueueBookingEvent(business, 'booking.created', booking)
  }
  return { booking, replay: false }
}

/**
 * Переводит бронь в новое состояние, проверяя допустимость перехода. Отмена
 * освобождает слоты, поэтому зал снова доступен для онлайн-брони.
 */
export async function transitionBooking(params: {
  business: Business
  booking: Booking
  status: BookingStatus
  by?: string | null
  payload?: Record<string, any>
  comment?: string
}): Promise<Booking> {
  const { business, booking, status } = params
  const bookingId = sid(booking._id) as string

  const allowed = ALLOWED_STATUS_TRANSITIONS[booking.status] || []
  if (booking.status === status) {
    return booking
  }
  if (!allowed.includes(status)) fail('INVALID_TRANSITION', { from: booking.status, to: status })

  const now = nowIso()
  const patch: Record<string, any> = {
    status,
    updatedAt: now,
    ...(status === 'cancelled' ? { cancelledAt: now } : {}),
    ...(params.comment !== undefined ? { comment: cleanText(params.comment, 500) } : {}),
  }

  await db.collection('bookings').updateOne({ _id: booking._id }, {
    $set: patch,
    $push: {
      history: {
        at: now,
        by: params.by ? String(params.by) : null,
        action: `status:${status}`,
        payload: params.payload || undefined,
      },
    },
  } as any)

  if (status === 'cancelled') {
    await releaseSlots(bookingId)
  }

  const updated = { ...booking, ...patch } as Booking

  if (status === 'cancelled') {
    await enqueueBookingEvent(business, 'booking.cancelled', updated)
  } else if (status === 'confirmed') {
    await enqueueBookingEvent(business, 'booking.updated', updated)
  } else {
    await enqueueBookingEvent(business, 'booking.updated', updated)
  }

  return updated
}

/** Перенос брони на новое время: пересчёт цены и перезапись слотов. */
export async function moveBooking(params: {
  business: Business
  booking: Booking
  startsAt: string
  endsAt: string
  by?: string | null
}): Promise<Booking> {
  const { business, booking, startsAt, endsAt } = params
  const businessId = sid(business._id) as string
  const bookingId = sid(booking._id) as string
  const hall = await requireBusinessHall(business, booking.hallId)
  const hallId = sid(hall._id) as string
  const now = nowIso()

  if (['cancelled', 'completed', 'no_show'].includes(booking.status)) fail('BOOKING_FINISHED')

  assertBookingWindow(business, hall, startsAt, endsAt, now)
  const step = slotStepMinutes(business, hall)

  const tariffs = await tariffsForHall(businessId, hallId)
  const promo = booking.promo ? await findPromoCode(businessId, booking.promo.code) : null
  const { price, discount, promoCode } = priceOf(business, hall, tariffs, startsAt, endsAt, promo)

  await releaseSlots(bookingId)
  const claimed = await claimSlots({ businessId, hallId, bookingId, startsAt, endsAt, stepMinutes: step })
  if (!claimed.ok) {
    // Возвращаем прежние слоты, чтобы бронь не «потеряла» своё время.
    const restored = await claimSlots({ businessId, hallId, bookingId, startsAt: booking.startsAt, endsAt: booking.endsAt, stepMinutes: step })
    if (!restored.ok) {
      // Редкая гонка: освобождённое окно успели занять, пока мы пробовали новое.
      // Бронь остаётся на старом времени, поэтому её слоты обязаны вернуться —
      // иначе зал перестанет считать это время занятым. Пишем в лог: данные нужно
      // проверить руками.
      console.error(`ipanema-core: слоты брони ${bookingId} не восстановлены после неудачного переноса (${booking.startsAt}–${booking.endsAt})`)
    }
    const busy = await hallBusyRanges(businessId, hallId, startsAt, endsAt, { ignoreBookingId: bookingId })
    fail('HALL_BUSY', {
      alternatives: alternativeSlots({
        business,
        hall,
        date: startsAt.slice(0, 10),
        durationMinutes: minutesBetween(startsAt, endsAt),
        busy,
      }),
    })
  }

  const patch: Record<string, any> = {
    startsAt,
    endsAt,
    durationMinutes: minutesBetween(startsAt, endsAt),
    price,
    promo: promo && promoCode ? { code: String(promo.code), discount } : null,
    updatedAt: now,
  }

  await db.collection('bookings').updateOne({ _id: booking._id }, {
    $set: patch,
    $push: { history: { at: now, by: params.by ? String(params.by) : null, action: 'moved', payload: { startsAt, endsAt } } },
  } as any)

  const updated = { ...booking, ...patch } as Booking
  await enqueueBookingEvent(business, 'booking.updated', updated)
  return updated
}

/** Оплата брони (ТЗ 3.6.3): статус оплаты и внесённая сумма. */
export async function updateBookingPayment(params: {
  business: Business
  booking: Booking
  paymentStatus: Booking['paymentStatus']
  paidAmount?: number
  by?: string | null
}): Promise<Booking> {
  const { business, booking, paymentStatus } = params
  const now = nowIso()
  const total = Number(booking.price?.total || 0)
  const paidAmount = params.paidAmount !== undefined
    ? Math.max(0, Number(params.paidAmount) || 0)
    : paymentStatus === 'paid' ? total : paymentStatus === 'unpaid' ? 0 : Number(booking.paidAmount || 0)

  const patch = { paymentStatus, paidAmount, updatedAt: now }
  await db.collection('bookings').updateOne({ _id: booking._id }, {
    $set: patch,
    $push: {
      history: { at: now, by: params.by ? String(params.by) : null, action: 'payment', payload: { paymentStatus, paidAmount } },
    },
  } as any)

  const updated = { ...booking, ...patch } as Booking
  await enqueueBookingEvent(business, 'booking.payment_changed', updated)
  if (paymentStatus === 'paid' && booking.paymentStatus !== 'paid') {
    // Визит считается один раз: повторное «оплачено» по той же брони не должно
    // наращивать счётчик (иначе он расходится с числом броней в списке клиентов).
    await db.collection('businessClients').updateOne(
      { businessId: sid(business._id), phone: booking.clientPhone },
      { $set: { lastVisitAt: booking.startsAt }, $inc: { visitsCount: 1 } },
    )
  }
  return updated
}

export function assertNotCancelled(booking: Booking) {
  if (['cancelled', 'completed', 'no_show'].includes(booking.status)) fail('BOOKING_FINISHED')
}

/** Дополнительная проверка рабочих часов перед публичным бронированием. */
export function assertPublicWindow(business: Business, hall: Hall, startsAt: string, endsAt: string, now: string) {
  assertBookingWindow(business, hall, startsAt, endsAt, now)
  assertWithinWorkingHours(business, hall, startsAt, endsAt)
}
