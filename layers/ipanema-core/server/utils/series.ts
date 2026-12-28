import type { BookingSeries, Business } from '#types'
import { dayjs, localToUtc, tzOf } from './time'

export interface SeriesOccurrence {
  dateKey: string
  startsAt: string
  endsAt: string
}

/**
 * Даты регулярной серии (ТЗ 3.6.2): по дням недели, начиная с `dateFrom`, до
 * `dateUntil` или до набора `untilCount` повторов.
 */
export function seriesOccurrences(series: BookingSeries, business: Business, limit = 500): SeriesOccurrence[] {
  const tz = tzOf(business)
  const weekdays = (series.weekdays || []).map(Number)
  if (!weekdays.length || !series.timeFrom || !series.dateFrom) return []

  const occurrences: SeriesOccurrence[] = []
  const maxCount = Number(series.untilCount || 0)
  let cursor = dayjs.tz(`${series.dateFrom} 12:00`, 'YYYY-MM-DD HH:mm', tz)
  const until = series.dateUntil
    ? dayjs.tz(`${series.dateUntil} 12:00`, 'YYYY-MM-DD HH:mm', tz)
    : cursor.add(365, 'day')

  for (let i = 0; i < limit && (cursor.isBefore(until) || cursor.isSame(until)); i++) {
    if (weekdays.includes(cursor.day())) {
      const dateKey = cursor.format('YYYY-MM-DD')
      const startsAt = localToUtc(dateKey, series.timeFrom, tz)
      occurrences.push({
        dateKey,
        startsAt,
        endsAt: dayjs(startsAt).add(Number(series.durationMinutes), 'minute').toISOString(),
      })
      if (maxCount && occurrences.length >= maxCount) break
    }
    cursor = cursor.add(1, 'day')
  }

  return occurrences
}
