import type { AnalyticsSummary, Booking, Business, Hall, OccupancyRow } from '#types'
import { dayjs, localDateKey, localDatesInRange, localTime, minutesOfDay, tzOf, workingWindow } from './time'
import { minutesBetween } from './time'
import { sid } from './ids'

/**
 * Аналитика загрузки и выручки (ТЗ 3.6.4).
 *
 * Считается по уже выбранным из базы броням за период, поэтому не делает ни
 * одного запроса к Mongo. Выручка — сумма цены неотменённых броней; оплаченная
 * выручка — только со статусом `paid`. Загрузка — отношение занятых минут к
 * рабочим часам залов за период.
 */

export function workingMinutesInRange(business: Business, hall: Hall, from: string, to: string): number {
  const tz = tzOf(business)
  let total = 0
  for (const dateKey of localDatesInRange(from, to, tz)) {
    const weekday = dayjs.tz(`${dateKey} 12:00`, 'YYYY-MM-DD HH:mm', tz).day()
    const window = workingWindow(hall.workingHours || [], weekday)
    if (!window) continue
    let minutes = minutesOfDay(window.to) - minutesOfDay(window.from)
    if (minutes <= 0) minutes += 24 * 60
    total += minutes
  }
  return total
}

export function buildAnalyticsSummary(params: {
  business: Business
  halls: Hall[]
  bookings: Booking[]
  from: string
  to: string
}): AnalyticsSummary {
  const { business, halls, from, to } = params
  const tz = tzOf(business)
  const bookings = params.bookings || []

  const active = bookings.filter(booking => booking.status !== 'cancelled')
  const cancelled = bookings.filter(booking => booking.status === 'cancelled')

  const revenue = active.reduce((sum, booking) => sum + Number(booking.price?.total || 0), 0)
  const paidRevenue = active
    .filter(booking => booking.paymentStatus === 'paid')
    .reduce((sum, booking) => sum + Number(booking.price?.total || 0), 0)

  const byHallMap = new Map<string, { name: string; revenue: number; bookings: number; minutes: number }>()
  for (const hall of halls) {
    byHallMap.set(sid(hall._id) as string, { name: hall.name, revenue: 0, bookings: 0, minutes: 0 })
  }
  for (const booking of active) {
    const key = sid(booking.hallId) as string
    const row = byHallMap.get(key) || { name: 'Зал', revenue: 0, bookings: 0, minutes: 0 }
    row.revenue += Number(booking.price?.total || 0)
    row.bookings += 1
    row.minutes += Number(booking.durationMinutes || minutesBetween(booking.startsAt, booking.endsAt))
    byHallMap.set(key, row)
  }

  const byHall = [...byHallMap.entries()].map(([hallId, row]) => {
    const hall = halls.find(item => sid(item._id) === hallId)
    const available = hall ? workingMinutesInRange(business, hall, from, to) : 0
    return {
      hallId,
      name: row.name,
      revenue: row.revenue,
      bookings: row.bookings,
      percent: available ? Math.round((row.minutes / available) * 100) : 0,
    }
  })

  const bookedMinutes = [...byHallMap.values()].reduce((sum, row) => sum + row.minutes, 0)
  const availableMinutes = halls.reduce((sum, hall) => sum + workingMinutesInRange(business, hall, from, to), 0)

  const occupancy: OccupancyRow[] = [
    {
      key: 'all',
      label: 'Все залы',
      bookedMinutes,
      availableMinutes,
      percent: availableMinutes ? Math.round((bookedMinutes / availableMinutes) * 100) : 0,
    },
    ...byHall.map(row => {
      const hall = halls.find(item => sid(item._id) === row.hallId)
      const available = hall ? workingMinutesInRange(business, hall, from, to) : 0
      const minutes = byHallMap.get(row.hallId)?.minutes || 0
      return {
        key: row.hallId,
        label: row.name,
        bookedMinutes: minutes,
        availableMinutes: available,
        percent: available ? Math.round((minutes / available) * 100) : 0,
      }
    }),
  ]

  const days = new Map<string, { revenue: number; bookings: number }>()
  for (const dateKey of localDatesInRange(from, to, tz)) {
    days.set(dateKey, { revenue: 0, bookings: 0 })
  }
  for (const booking of active) {
    const dateKey = localDateKey(booking.startsAt, tz)
    const row = days.get(dateKey) || { revenue: 0, bookings: 0 }
    row.revenue += Number(booking.price?.total || 0)
    row.bookings += 1
    days.set(dateKey, row)
  }

  const hours = new Array(24).fill(0).map(() => 0)
  for (const booking of active) {
    const startHour = Number(localTime(booking.startsAt, tz).slice(0, 2))
    for (let minute = 0; minute < Number(booking.durationMinutes || 0); minute += 60) {
      const hour = Math.floor((startHour * 60 + minute) / 60) % 24
      hours[hour] += 1
    }
  }
  const maxHour = Math.max(1, ...hours)

  const clientMap = new Map<string, { name: string; phone?: string; bookings: number; revenue: number; clientId?: string | null }>()
  for (const booking of active) {
    const key = booking.clientPhone || sid(booking.clientId) || 'unknown'
    const row = clientMap.get(key) || { name: booking.clientName || 'Без имени', phone: booking.clientPhone, bookings: 0, revenue: 0, clientId: sid(booking.clientId) }
    row.bookings += 1
    row.revenue += Number(booking.price?.total || 0)
    clientMap.set(key, row)
  }

  return {
    from,
    to,
    revenue,
    paidRevenue,
    bookingsCount: active.length,
    cancelledCount: cancelled.length,
    averageCheck: active.length ? Math.round(revenue / active.length) : 0,
    cancelRate: bookings.length ? Math.round((cancelled.length / bookings.length) * 100) : 0,
    occupancy,
    byHall: byHall.sort((a, b) => b.revenue - a.revenue),
    byDay: [...days.entries()].map(([date, row]) => ({ date, ...row })),
    byHour: hours.map((count, hour) => ({ hour, bookings: count, percent: Math.round((count / maxHour) * 100) })),
    topClients: [...clientMap.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 10),
  }
}
