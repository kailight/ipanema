import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'
import type { WorkingHours } from '#types'

dayjs.extend(utc)
dayjs.extend(timezone)

export const DEFAULT_TIMEZONE = 'Europe/Moscow'

/** Таймзона бизнеса с разумным значением по умолчанию. */
export function tzOf(business?: { timezone?: string } | null): string {
  return business?.timezone || DEFAULT_TIMEZONE
}

/** Момент времени в таймзоне бизнеса. */
export function inZone(iso: string | Date, tz = DEFAULT_TIMEZONE) {
  return dayjs(iso).tz(tz)
}

/** `YYYY-MM-DD` в таймзоне бизнеса. */
export function localDateKey(iso: string | Date, tz = DEFAULT_TIMEZONE): string {
  return inZone(iso, tz).format('YYYY-MM-DD')
}

/** День недели в таймзоне бизнеса: 0 — воскресенье … 6 — суббота. */
export function localWeekday(iso: string | Date, tz = DEFAULT_TIMEZONE): number {
  return inZone(iso, tz).day()
}

/** `HH:mm` в таймзоне бизнеса. */
export function localTime(iso: string | Date, tz = DEFAULT_TIMEZONE): string {
  return inZone(iso, tz).format('HH:mm')
}

/** Локальные дата + время → UTC ISO. */
export function localToUtc(dateKey: string, time: string, tz = DEFAULT_TIMEZONE): string {
  return dayjs.tz(`${dateKey} ${time}`, 'YYYY-MM-DD HH:mm', tz).toISOString()
}

/** Минуты от полуночи для `HH:mm`. */
export function minutesOfDay(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

export function minutesBetween(from: string | Date, to: string | Date): number {
  return Math.round((dayjs(to).valueOf() - dayjs(from).valueOf()) / 60000)
}

export function addMinutes(iso: string | Date, minutes: number): string {
  return dayjs(iso).add(minutes, 'minute').toISOString()
}

/** `HH:mm` из числа минут от полуночи. */
export function timeOfMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function roundUpToStep(iso: string | Date, stepMinutes: number): string {
  const ts = dayjs(iso).valueOf()
  const stepMs = stepMinutes * 60000
  return new Date(Math.ceil(ts / stepMs) * stepMs).toISOString()
}

export function roundDownToStep(iso: string | Date, stepMinutes: number): string {
  const ts = dayjs(iso).valueOf()
  const stepMs = stepMinutes * 60000
  return new Date(Math.floor(ts / stepMs) * stepMs).toISOString()
}

export function isAligned(iso: string | Date, stepMinutes: number): boolean {
  const ts = dayjs(iso).valueOf()
  return ts % (stepMinutes * 60000) === 0
}

/** Рабочее окно дня недели для конкретного момента, если день рабочий. */
export function workingWindow(workingHours: WorkingHours[], weekday: number): WorkingHours | undefined {
  return (workingHours || []).find(w => Number(w.weekday) === Number(weekday))
}

/**
 * Все локальные даты, которые затрагивает интервал (включительно по началу и
 * концу), в таймзоне бизнеса.
 */
export function localDatesInRange(from: string | Date, to: string | Date, tz = DEFAULT_TIMEZONE): string[] {
  const start = inZone(from, tz).startOf('day')
  const end = inZone(to, tz).startOf('day')
  const dates: string[] = []
  let cursor = start
  // Предохранитель от бесконечного цикла при некорректных данных.
  for (let i = 0; i < 400 && (cursor.isBefore(end) || cursor.isSame(end)); i++) {
    dates.push(cursor.format('YYYY-MM-DD'))
    cursor = cursor.add(1, 'day')
  }
  return dates
}

export { dayjs }
