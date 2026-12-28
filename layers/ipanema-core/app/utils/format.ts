import dayjs from 'dayjs'
import type { BookingStatus, PaymentStatus } from '#types'

/**
 * Форматирование доменных значений для интерфейса.
 *
 * Суммы в системе хранятся в рублях (целое число), время — в UTC ISO, поэтому
 * даты всегда показываются в таймзоне бизнеса, а деньги — с русским разделителем
 * разрядов.
 */

export const IPN_WEEKDAYS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб']

export function formatMoney(amount: number | null | undefined, currency = 'RUB'): string {
  const value = Number(amount || 0)
  const formatted = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(value)
  const suffix = currency === 'RUB' ? '₽' : currency
  return `${formatted} ${suffix}`
}

export function formatDate(iso: string | Date | null | undefined, tz = 'Europe/Moscow'): string {
  if (!iso) return '—'
  return dayjs(iso).tz(tz).format('DD.MM.YYYY')
}

export function formatTime(iso: string | Date | null | undefined, tz = 'Europe/Moscow'): string {
  if (!iso) return '—'
  return dayjs(iso).tz(tz).format('HH:mm')
}

export function formatDateTime(iso: string | Date | null | undefined, tz = 'Europe/Moscow'): string {
  if (!iso) return '—'
  return dayjs(iso).tz(tz).format('DD.MM.YYYY HH:mm')
}

/** Интервал брони одной строкой: `12.05.2026 10:00–12:00`. */
export function formatRange(startsAt: string, endsAt: string, tz = 'Europe/Moscow'): string {
  return `${formatDate(startsAt, tz)} ${formatTime(startsAt, tz)}–${formatTime(endsAt, tz)}`
}

export function durationLabel(minutes: number): string {
  const value = Number(minutes || 0)
  const hours = Math.floor(value / 60)
  const rest = value % 60
  if (!hours) return `${rest} мин`
  if (!rest) return `${hours} ч`
  return `${hours} ч ${rest} мин`
}

const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  new: 'Новая',
  confirmed: 'Подтверждена',
  cancelled: 'Отменена',
  completed: 'Завершена',
  no_show: 'Неявка',
}

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  unpaid: 'Не оплачена',
  partial: 'Частично',
  paid: 'Оплачена',
  refunded: 'Возврат',
}

export function bookingStatusLabel(status: BookingStatus | string | undefined): string {
  return BOOKING_STATUS_LABELS[status as BookingStatus] || String(status || '')
}

export function paymentStatusLabel(status: PaymentStatus | string | undefined): string {
  return PAYMENT_STATUS_LABELS[status as PaymentStatus] || String(status || '')
}

/** Тон статуса для бейджа: цветовая роль. */
export function bookingStatusTone(status: string): 'success' | 'warning' | 'danger' | 'muted' {
  if (status === 'confirmed' || status === 'completed') return 'success'
  if (status === 'new') return 'warning'
  if (status === 'cancelled' || status === 'no_show') return 'danger'
  return 'muted'
}

export function paymentStatusTone(status: string): 'success' | 'warning' | 'danger' | 'muted' {
  if (status === 'paid') return 'success'
  if (status === 'partial') return 'warning'
  if (status === 'refunded') return 'danger'
  return 'muted'
}
