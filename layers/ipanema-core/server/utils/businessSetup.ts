import type { Business, Hall, WorkingHours } from '#types'
import { db } from '../../../eve-core/server/utils/mongo/!connect'
import { normalizeSlug, isValidSlug, RESERVED_SLUGS } from './slug'
import { fail } from './errors'
import { cleanText, nowIso, sid } from './ids'

/**
 * Создание бизнеса (тенанта) и его стартовое наполнение (ТЗ 3.2).
 *
 * Новый бизнес получает адрес, владельца, один адрес площадки, один зал с
 * рабочими часами и базовый тариф. Так сразу после онбординга можно открыть
 * календарь и принять первую бронь — пустой бизнес без зала и тарифа
 * тестировать нечего.
 */

export function defaultWorkingHours(from = '09:00', to = '22:00'): WorkingHours[] {
  return [0, 1, 2, 3, 4, 5, 6].map(weekday => ({ weekday, from, to }))
}

export function defaultBookingSettings() {
  return {
    minDurationMinutes: 60,
    maxDurationMinutes: 8 * 60,
    slotStepMinutes: 30,
    bufferMinutes: 0,
    autoConfirm: true,
    cancelBeforeHours: 24,
  }
}

/** Свободный адрес бизнеса: из названия, с числовым суффиксом при занятости. */
export async function allocateSlug(desired: string): Promise<string> {
  const base = normalizeSlug(desired) || 'hall'
  if (RESERVED_SLUGS.includes(base)) {
    // Служебное имя не отдаём, но и не мешаем: добавляем суффикс.
    return allocateSlug(`${base}-hall`)
  }
  if (!isValidSlug(base)) fail('SLUG_RESERVED')

  for (let attempt = 0; attempt < 30; attempt++) {
    const candidate = attempt === 0 ? base : `${base}-${attempt + 1}`
    const taken = await db.collection('businesses').findOne({ slug: candidate })
    if (!taken) return candidate
  }
  fail('SLUG_TAKEN')
}

export interface OnboardingInput {
  accountId: string
  name: string
  slug?: string
  timezone?: string
  currency?: string
  phone?: string
  email?: string
  address?: string
  hallName?: string
  pricePerHour?: number
}

export async function createBusinessWithDefaults(input: OnboardingInput): Promise<Business> {
  const name = cleanText(input.name, 120)
  if (name.length < 2) fail('VALIDATION', { field: 'name', message: 'Укажите название зала' })

  const slug = input.slug ? normalizeSlug(input.slug) : await allocateSlug(name)
  if (!isValidSlug(slug)) fail('SLUG_RESERVED', { slug })

  const taken = await db.collection('businesses').findOne({ slug })
  if (taken) fail('SLUG_TAKEN', { slug })

  const now = nowIso()
  const pricePerHour = Number(input.pricePerHour || 1500)

  const business: Business = {
    slug,
    name,
    status: 'active',
    ownerAccountId: String(input.accountId),
    staffAccountIds: [],
    timezone: cleanText(input.timezone, 60) || 'Europe/Moscow',
    currency: cleanText(input.currency, 8) || 'RUB',
    contacts: {
      phone: cleanText(input.phone, 40),
      email: cleanText(input.email, 120),
      address: cleanText(input.address, 200),
    },
    bookingSettings: defaultBookingSettings(),
    defaultPricePerHour: pricePerHour,
    onboarding: { steps: ['business', 'location', 'hall', 'tariff'], completedAt: now },
    createdAt: now,
    updatedAt: now,
  }

  const inserted = await db.collection('businesses').insertOne(business as any)
  const businessId = sid(inserted.insertedId) as string
  business._id = businessId

  const locationResult = await db.collection('locations').insertOne({
    businessId,
    name: cleanText(input.address, 120) || 'Основная площадка',
    address: cleanText(input.address, 200),
    timezone: business.timezone,
    createdAt: now,
  })
  const locationId = sid(locationResult.insertedId) as string

  const hallName = cleanText(input.hallName, 120) || 'Зал 1'
  const hall: Hall = {
    businessId,
    locationId,
    name: hallName,
    description: '',
    color: '#ff783c',
    status: 'active',
    workingHours: defaultWorkingHours(),
    slotStepMinutes: 30,
    onlineBooking: true,
    createdAt: now,
    updatedAt: now,
  }
  await db.collection('halls').insertOne(hall as any)

  await db.collection('tariffs').insertOne({
    businessId,
    hallId: null,
    name: 'Базовый',
    priority: 0,
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    timeFrom: '00:00',
    timeTo: '23:59',
    pricePerHour,
    createdAt: now,
    updatedAt: now,
  })

  await db.collection('eventLog').insertOne({
    businessId,
    direction: 'in',
    type: 'business.created',
    status: 'ok',
    at: now,
  })

  return business
}
