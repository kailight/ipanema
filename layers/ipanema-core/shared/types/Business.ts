import type { ID } from './ID'

/** Бизнес (тенант платформы). Живёт на своём поддомене `<slug>.<домен>`. */
export default interface Business {
  _id?: ID
  /** Уникальный идентификатор поддомена: `ipanema`, `dance-hall-1`. */
  slug: string
  name: string
  /** `draft` — онбординг не завершён, публичная бронь недоступна. */
  status: 'draft' | 'active' | 'suspended'
  ownerAccountId: ID
  /** Сотрудники бизнеса: менеджеры и администраторы залов. */
  staffAccountIds?: ID[]
  /** Таймзона залов; все рабочие часы и тарифы трактуются в ней. */
  timezone: string
  currency: string
  contacts?: BusinessContacts
  bookingSettings?: BookingSettings
  /** Цена за час для минут, не покрытых ни одним тарифным правилом. */
  defaultPricePerHour?: number
  onboarding?: BusinessOnboarding
  createdAt?: string
  updatedAt?: string
}

export interface BusinessContacts {
  phone?: string
  email?: string
  address?: string
}

export interface BookingSettings {
  minDurationMinutes: number
  maxDurationMinutes: number
  /** Шаг сетки бронирования по умолчанию. */
  slotStepMinutes: number
  /** Технический перерыв между бронями одного зала. */
  bufferMinutes: number
  /** `true` — бронь клиента сразу подтверждена, `false` — ждёт админа. */
  autoConfirm: boolean
  /** За сколько часов до начала клиент может отменить сам. */
  cancelBeforeHours: number
}

export interface BusinessOnboarding {
  steps: string[]
  completedAt?: string
}
