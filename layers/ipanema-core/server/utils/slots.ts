import type { Business, Hall, Tariff, AvailabilityWindow } from '#types'
import { fail } from './errors'
import {
  addMinutes,
  dayjs,
  localDateKey,
  localDatesInRange,
  localToUtc,
  localWeekday,
  minutesBetween,
  minutesOfDay,
  timeOfMinutes,
  tzOf,
  workingWindow,
} from './time'

export const DEFAULT_SLOT_STEP = 30

export function slotStepMinutes(business: Business, hall: Hall): number {
  return Number(hall?.slotStepMinutes || business?.bookingSettings?.slotStepMinutes || DEFAULT_SLOT_STEP)
}

export function minDurationMinutes(business: Business, hall: Hall): number {
  return Number(business?.bookingSettings?.minDurationMinutes || 30)
}

export function maxDurationMinutes(business: Business, hall: Hall): number {
  return Number(business?.bookingSettings?.maxDurationMinutes || 24 * 60)
}

export function bufferMinutes(business: Business): number {
  return Number(business?.bookingSettings?.bufferMinutes || 0)
}

/** Стартовые моменты слотов сетки, покрывающие интервал [startsAt, endsAt). */
export function slotStarts(startsAt: string, endsAt: string, stepMinutes: number): string[] {
  const step = Math.max(5, Number(stepMinutes) || DEFAULT_SLOT_STEP)
  let cursor = dayjs(startsAt).valueOf()
  const end = dayjs(endsAt).valueOf()
  const slots: string[] = []
  for (let i = 0; i < 10000 && cursor < end; i++) {
    slots.push(new Date(cursor).toISOString())
    cursor += step * 60000
  }
  return slots
}

export function assertAlignedToGrid(startsAt: string, stepMinutes: number): void {
  const stepMs = Math.max(5, Number(stepMinutes) || DEFAULT_SLOT_STEP) * 60000
  if (dayjs(startsAt).valueOf() % stepMs !== 0) fail('NOT_ALIGNED_TO_GRID', { stepMinutes })
}

export function assertNotPast(startsAt: string, now: string): void {
  if (dayjs(startsAt).valueOf() < dayjs(now).valueOf()) fail('PAST_TIME')
}

export function assertDuration(business: Business, hall: Hall, durationMinutes: number): void {
  const min = minDurationMinutes(business, hall)
  const max = maxDurationMinutes(business, hall)
  if (durationMinutes < min) fail('DURATION_TOO_SHORT', { min })
  if (durationMinutes > max) fail('DURATION_TOO_LONG', { max })
}

/**
 * Интервал должен целиком попадать в рабочие часы зала. Бронь через полночь
 * проверяется по частям: каждая локальная дата со своим днём недели.
 */
export function assertWithinWorkingHours(business: Business, hall: Hall, startsAt: string, endsAt: string): void {
  const tz = tzOf(business)
  const hours = hall?.workingHours || []

  for (const dateKey of localDatesInRange(startsAt, endsAt, tz)) {
    const weekday = dayjs.tz(`${dateKey} 12:00`, 'YYYY-MM-DD HH:mm', tz).day()
    const dayStart = localToUtc(dateKey, '00:00', tz)
    const nextDate = dayjs.tz(`${dateKey} 12:00`, 'YYYY-MM-DD HH:mm', tz).add(1, 'day').format('YYYY-MM-DD')
    const dayEnd = localToUtc(nextDate, '00:00', tz)

    const overlapFrom = dayjs(Math.max(dayjs(startsAt).valueOf(), dayjs(dayStart).valueOf())).toISOString()
    const overlapTo = dayjs(Math.min(dayjs(endsAt).valueOf(), dayjs(dayEnd).valueOf())).toISOString()
    if (dayjs(overlapTo).valueOf() <= dayjs(overlapFrom).valueOf()) continue

    const window = workingWindow(hours, weekday)
    if (!window) fail('OUTSIDE_WORKING_HOURS', { date: dateKey, weekday })

    const windowFrom = localToUtc(dateKey, window.from, tz)
    const windowTo = localToUtc(dateKey, window.to, tz)
    // `to` может быть `00:00` или меньше `from` — считаем окно уходящим в
    // следующие сутки.
    const effectiveTo = dayjs(windowTo).valueOf() <= dayjs(windowFrom).valueOf()
      ? addMinutes(windowTo, 24 * 60)
      : windowTo

    if (dayjs(overlapFrom).valueOf() < dayjs(windowFrom).valueOf()
      || dayjs(overlapTo).valueOf() > dayjs(effectiveTo).valueOf()) {
      fail('OUTSIDE_WORKING_HOURS', { date: dateKey, from: window.from, to: window.to })
    }
  }
}

/** Полная проверка окна брони до записи в БД. */
export function assertBookingWindow(
  business: Business,
  hall: Hall,
  startsAt: string,
  endsAt: string,
  now: string,
): void {
  const duration = minutesBetween(startsAt, endsAt)
  assertNotPast(startsAt, now)
  assertDuration(business, hall, duration)
  assertAlignedToGrid(startsAt, slotStepMinutes(business, hall))
  assertAlignedToGrid(endsAt, slotStepMinutes(business, hall))
  assertWithinWorkingHours(business, hall, startsAt, endsAt)
}

/** Интервалы занятости броней, расширенные буфером между бронями. */
export function occupiedRanges(
  items: Array<{ startsAt: string; endsAt: string }>,
  buffer = 0,
): Array<{ from: number; to: number }> {
  return (items || [])
    .map(item => ({
      from: dayjs(item.startsAt).valueOf(),
      to: dayjs(item.endsAt).valueOf() + buffer * 60000,
    }))
    .sort((a, b) => a.from - b.from)
}

export function rangesOverlap(a: { from: number; to: number }, b: { from: number; to: number }): boolean {
  return a.from < b.to && b.from < a.to
}

/**
 * Свободные окна зала в пределах [from, to] при заданной занятости. Используется
 * публичной страницей бронирования и подсказкой «ближайшее свободное время».
 */
export function freeWindows(params: {
  business: Business
  hall: Hall
  from: string
  to: string
  busy: Array<{ startsAt: string; endsAt: string }>
  /** Если задан — окна не длиннее этого значения (минуты). */
  maxWindowMinutes?: number
  /** Показывать только окна длиной не меньше этого значения. */
  minWindowMinutes?: number
}): AvailabilityWindow[] {
  const { business, hall, from, to, busy } = params
  const tz = tzOf(business)
  const step = slotStepMinutes(business, hall)
  const buffer = bufferMinutes(business)
  const minWindow = Math.max(Number(params.minWindowMinutes || minDurationMinutes(business, hall)) || 15, step)
  const maxWindow = Number(params.maxWindowMinutes || maxDurationMinutes(business, hall))
  const occupied = occupiedRanges(busy, buffer).filter(range => !(range.to <= dayjs(from).valueOf() || range.from >= dayjs(to).valueOf()))

  const windows: AvailabilityWindow[] = []

  for (const dateKey of localDatesInRange(from, to, tz)) {
    const weekday = dayjs.tz(`${dateKey} 12:00`, 'YYYY-MM-DD HH:mm', tz).day()
    const window = workingWindow(hall?.workingHours || [], weekday)
    if (!window) continue

    let dayFrom = dayjs(Math.max(dayjs(localToUtc(dateKey, window.from, tz)).valueOf(), dayjs(from).valueOf()))
    const windowToLocal = dayjs(localToUtc(dateKey, window.to, tz))
    const dayTo = dayjs(Math.min(
      (windowToLocal.valueOf() <= windowToLocal.startOf('day').valueOf() ? windowToLocal.add(1, 'day') : windowToLocal).valueOf(),
      dayjs(to).valueOf(),
    ))

    let cursor = dayFrom
    while (cursor.valueOf() < dayTo.valueOf()) {
      const cursorMs = cursor.valueOf()
      const blocking = occupied.find(range => range.from <= cursorMs && range.to > cursorMs)
      if (blocking) {
        cursor = dayjs(roundUpToStep(new Date(blocking.to).toISOString(), step))
        continue
      }

      const nextRange = occupied.find(range => range.from > cursorMs)
      const freeUntil = Math.min(nextRange ? nextRange.from : dayTo.valueOf(), dayTo.valueOf())
      const availableMinutes = Math.floor((freeUntil - cursorMs) / 60000)

      if (availableMinutes >= minWindow) {
        const usable = Math.min(availableMinutes, maxWindow)
        // Окно укладываем по шагу сетки снизу.
        const usableMinutes = Math.floor(usable / step) * step
        if (usableMinutes >= minWindow) {
          windows.push({
            hallId: hall?._id,
            startsAt: cursor.toISOString(),
            endsAt: addMinutes(cursor.toISOString(), usableMinutes),
            durationMinutes: usableMinutes,
            price: 0,
            remainingMinutes: availableMinutes,
          })
        }
      }

      cursor = dayjs(new Date(nextRange ? nextRange.from : dayTo.valueOf()))
      if (!nextRange) break
    }
  }

  return windows
}

function roundUpToStep(iso: string, stepMinutes: number): string {
  const stepMs = Math.max(5, stepMinutes) * 60000
  return new Date(Math.ceil(dayjs(iso).valueOf() / stepMs) * stepMs).toISOString()
}

/** Подсказка для 409: ближайшие свободные окна нужной длительности. */
export function alternativeSlots(params: {
  business: Business
  hall: Hall
  date: string
  durationMinutes: number
  busy: Array<{ startsAt: string; endsAt: string }>
  limit?: number
}): Array<{ startsAt: string; endsAt: string; durationMinutes: number }> {
  const { business, hall, date, durationMinutes } = params
  const tz = tzOf(business)
  const dayFrom = localToUtc(date, '00:00', tz)
  const dayTo = dayjs.tz(`${date} 12:00`, 'YYYY-MM-DD HH:mm', tz).add(1, 'day').toISOString()

  return freeWindows({
    business,
    hall,
    from: dayFrom,
    to: dayTo,
    busy: params.busy,
    minWindowMinutes: durationMinutes,
    maxWindowMinutes: durationMinutes,
  })
    .slice(0, params.limit || 3)
    .map(window => ({
      startsAt: window.startsAt,
      endsAt: addMinutes(window.startsAt, durationMinutes),
      durationMinutes,
    }))
}

export { timeOfMinutes, minutesOfDay, localWeekday, localDateKey, minutesBetween }
