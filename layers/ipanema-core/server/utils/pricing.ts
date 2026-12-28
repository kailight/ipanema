import type { Business, Hall, Tariff, Price, PriceSegment, PromoCode } from '#types'
import { fail } from './errors'
import {
  dayjs,
  localDateKey,
  localDatesInRange,
  localWeekday,
  minutesBetween,
  minutesOfDay,
  tzOf,
} from './time'

export interface PricingInput {
  business: Business
  hall: Hall
  tariffs: Tariff[]
  /** Начало брони, UTC ISO. */
  startsAt: string
  /** Конец брони, UTC ISO. */
  endsAt: string
  promo?: PromoCode | null
}

export interface PricingResult {
  price: Price
  discount: number
  promoCode: string | null
  segments: PriceSegment[]
}

export function tariffWindow(rule: Tariff): { from: number; to: number } {
  return { from: minutesOfDay(rule.timeFrom), to: minutesOfDay(rule.timeTo) }
}

/**
 * Подходит ли правило к моменту внутри брони.
 * `localMinutes` — минуты от полуночи в таймзоне бизнеса.
 */
export function ruleMatches(rule: Tariff, hallId: any, dateKey: string, weekday: number, localMinutes: number): boolean {
  if (rule.hallId && String(rule.hallId) !== String(hallId)) return false
  if (rule.daysOfWeek?.length && !rule.daysOfWeek.map(Number).includes(weekday)) return false
  if (rule.validFrom && dateKey < String(rule.validFrom).slice(0, 10)) return false
  if (rule.validTo && dateKey > String(rule.validTo).slice(0, 10)) return false
  const { from, to } = tariffWindow(rule)
  // Окно внутри суток. Ночные окна (через полночь) задаются двумя правилами —
  // это осознанное ограничение прототипа, см. docs/business-logic.md.
  if (to <= from) return localMinutes >= from
  return localMinutes >= from && localMinutes < to
}

/**
 * Выбор правила: сначала специфичность зала, затем узость окна, затем priority.
 * Возвращает `null`, если ни одно правило не покрывает момент.
 */
export function selectTariffRule(
  tariffs: Tariff[],
  hallId: any,
  dateKey: string,
  weekday: number,
  localMinutes: number,
): Tariff | null {
  const candidates = (tariffs || []).filter(rule => ruleMatches(rule, hallId, dateKey, weekday, localMinutes))
  if (!candidates.length) return null

  const score = (rule: Tariff) => {
    const { from, to } = tariffWindow(rule)
    const width = to > from ? to - from : 1440 - from + to
    return (rule.hallId ? 10000 : 0) + (1440 - width) + Number(rule.priority || 0)
  }

  return candidates.sort((a, b) => score(b) - score(a))[0] || null
}

/**
 * Границы отрезков: начало и конец брони, локальные полуночи и все границы
 * тарифных окон внутри интервала. По ним бронь режется на куски, каждый из
 * которых тарифицируется одним правилом (ТЗ 3.3).
 */
function cutPoints(business: Business, tariffs: Tariff[], startsAt: string, endsAt: string): number[] {
  const tz = tzOf(business)
  const startTs = dayjs(startsAt).valueOf()
  const endTs = dayjs(endsAt).valueOf()
  const points = new Set<number>([startTs, endTs])

  for (const dateKey of localDatesInRange(startsAt, endsAt, tz)) {
    for (const rule of tariffs || []) {
      for (const time of [rule.timeFrom, rule.timeTo]) {
        const parsed = dayjs.tz(`${dateKey} ${time}`, 'YYYY-MM-DD HH:mm', tz)
        if (!parsed.isValid()) continue
        points.add(parsed.valueOf())
      }
    }
  }

  return [...points].filter(ts => ts > startTs && ts < endTs).sort((a, b) => a - b)
}

/**
 * Расчёт стоимости брони. Каждый отрезок считается целым числом минорных
 * единиц, итог — сумма отрезков, поэтому разбивка всегда сходится с итогом.
 */
export function calculatePrice(input: PricingInput): PricingResult {
  const { business, hall, tariffs, startsAt, endsAt, promo } = input
  const tz = tzOf(business)
  const currency = business?.currency || 'RUB'

  if (dayjs(endsAt).valueOf() <= dayjs(startsAt).valueOf()) {
    fail('VALIDATION', { field: 'endsAt', message: 'Конец брони раньше начала' })
  }

  const bounds = [dayjs(startsAt).valueOf(), ...cutPoints(business, tariffs, startsAt, endsAt), dayjs(endsAt).valueOf()]
  const segments: PriceSegment[] = []

  for (let i = 0; i < bounds.length - 1; i++) {
    const fromTs = bounds[i] as number
    const toTs = bounds[i + 1] as number
    if (toTs <= fromTs) continue

    const fromIso = new Date(fromTs).toISOString()
    const toIso = new Date(toTs).toISOString()
    const dateKey = localDateKey(fromIso, tz)
    const weekday = localWeekday(fromIso, tz)
    // Минуты берём из середины отрезка: так отрезок не «перескакивает» в
    // следующее правило из-за границы включительно/исключительно.
    const middle = new Date((fromTs + toTs) / 2).toISOString()
    const localMinutes = minutesOfDay(dayjs(middle).tz(tz).format('HH:mm'))
    const minutes = minutesBetween(fromIso, toIso)

    const rule = selectTariffRule(tariffs || [], hall?._id, dateKey, weekday, localMinutes)

    if (!rule && !business?.defaultPricePerHour) {
      fail('NO_TARIFF', { from: fromIso, to: toIso, message: 'Нет тарифа и не задана базовая цена' })
    }

    const pricePerHour = rule ? Number(rule.pricePerHour) : Number(business.defaultPricePerHour)
    const amount = Math.round((minutes * pricePerHour) / 60)

    segments.push({
      tariffId: rule?._id || null,
      label: rule?.name || 'base',
      from: fromIso,
      to: toIso,
      minutes,
      amount,
    })
  }

  const total = segments.reduce((sum, segment) => sum + segment.amount, 0)
  const { discount, promoCode } = promo
    ? promoDiscount(promo, { hallId: hall?._id, durationMinutes: minutesBetween(startsAt, endsAt), total, at: startsAt })
    : { discount: 0, promoCode: null }

  const price: Price = {
    total: total - discount,
    currency,
    breakdown: segments,
  }

  return { price, discount, promoCode, segments }
}

/**
 * Проверка и расчёт скидки по промокоду (ТЗ 3.6.1): срок действия, лимит
 * использований, применимость к залу и минимальной длительности.
 */
export function promoDiscount(
  promo: PromoCode,
  context: { hallId?: any; durationMinutes: number; total: number; at: string },
): { discount: number; promoCode: string } {
  if (!promo || promo.status !== 'active') fail('PROMO_NOT_FOUND')

  const at = context.at
  if (promo.validFrom && at < promo.validFrom) fail('PROMO_EXPIRED')
  if (promo.validUntil && at > promo.validUntil) fail('PROMO_EXPIRED')
  if (typeof promo.maxUses === 'number' && promo.usedCount >= promo.maxUses) fail('PROMO_EXHAUSTED')
  if (promo.hallIds?.length && !promo.hallIds.map(String).includes(String(context.hallId))) {
    fail('PROMO_NOT_APPLICABLE', { reason: 'hall' })
  }
  if (promo.minDurationMinutes && context.durationMinutes < promo.minDurationMinutes) {
    fail('PROMO_NOT_APPLICABLE', { reason: 'duration', minDurationMinutes: promo.minDurationMinutes })
  }

  let discount = promo.kind === 'percent'
    ? Math.round((context.total * Number(promo.value)) / 100)
    : Math.round(Number(promo.value))

  if (promo.maxDiscount) discount = Math.min(discount, Math.round(Number(promo.maxDiscount)))
  discount = Math.max(0, Math.min(discount, context.total))

  return { discount, promoCode: promo.code }
}
