/**
 * Ошибки домена: единый способ сообщить о нарушении бизнес-правила так, чтобы
 * HTTP-слой вернул осмысленный код и текст, а не 500.
 */
export type DomainErrorCode =
  | 'NO_TARIFF'
  | 'OUTSIDE_WORKING_HOURS'
  | 'NOT_ALIGNED_TO_GRID'
  | 'DURATION_TOO_SHORT'
  | 'DURATION_TOO_LONG'
  | 'HALL_BUSY'
  | 'HALL_ARCHIVED'
  | 'HALL_NOT_ONLINE'
  | 'PAST_TIME'
  | 'BOOKING_NOT_FOUND'
  | 'BOOKING_FINISHED'
  | 'INVALID_TRANSITION'
  | 'PROMO_NOT_FOUND'
  | 'PROMO_EXPIRED'
  | 'PROMO_EXHAUSTED'
  | 'PROMO_NOT_APPLICABLE'
  | 'BUSINESS_NOT_FOUND'
  | 'BUSINESS_DRAFT'
  | 'SLUG_TAKEN'
  | 'SLUG_RESERVED'
  | 'VALIDATION'
  | 'NOT_AUTHORIZED'
  | 'FORBIDDEN'
  | 'RATE_LIMITED'
  | 'IDEMPOTENT_REPLAY'

const STATUS: Record<DomainErrorCode, number> = {
  NO_TARIFF: 422,
  OUTSIDE_WORKING_HOURS: 422,
  NOT_ALIGNED_TO_GRID: 422,
  DURATION_TOO_SHORT: 422,
  DURATION_TOO_LONG: 422,
  HALL_BUSY: 409,
  HALL_ARCHIVED: 422,
  HALL_NOT_ONLINE: 403,
  PAST_TIME: 422,
  BOOKING_NOT_FOUND: 404,
  BOOKING_FINISHED: 409,
  INVALID_TRANSITION: 409,
  PROMO_NOT_FOUND: 422,
  PROMO_EXPIRED: 422,
  PROMO_EXHAUSTED: 422,
  PROMO_NOT_APPLICABLE: 422,
  BUSINESS_NOT_FOUND: 404,
  BUSINESS_DRAFT: 403,
  SLUG_TAKEN: 409,
  SLUG_RESERVED: 422,
  VALIDATION: 400,
  NOT_AUTHORIZED: 401,
  FORBIDDEN: 403,
  RATE_LIMITED: 429,
  IDEMPOTENT_REPLAY: 200,
}

const MESSAGES: Record<DomainErrorCode, string> = {
  NO_TARIFF: 'Для этого времени не задана стоимость — тарифный интервал не покрывает бронь',
  OUTSIDE_WORKING_HOURS: 'Время вне рабочих часов зала',
  NOT_ALIGNED_TO_GRID: 'Время не кратно шагу сетки бронирования',
  DURATION_TOO_SHORT: 'Слишком короткая бронь',
  DURATION_TOO_LONG: 'Слишком длинная бронь',
  HALL_BUSY: 'Это время уже занято',
  HALL_ARCHIVED: 'Зал архивирован',
  HALL_NOT_ONLINE: 'Зал недоступен для онлайн-бронирования',
  PAST_TIME: 'Нельзя бронировать время в прошлом',
  BOOKING_NOT_FOUND: 'Бронь не найдена',
  BOOKING_FINISHED: 'Бронь завершена или отменена — изменения невозможны',
  INVALID_TRANSITION: 'Недопустимый переход статуса',
  PROMO_NOT_FOUND: 'Промокод не найден',
  PROMO_EXPIRED: 'Промокод не действует в это время',
  PROMO_EXHAUSTED: 'Промокод исчерпан',
  PROMO_NOT_APPLICABLE: 'Промокод не подходит к этой брони',
  BUSINESS_NOT_FOUND: 'Бизнес не найден',
  BUSINESS_DRAFT: 'Регистрация бизнеса не завершена',
  SLUG_TAKEN: 'Такой адрес уже занят',
  SLUG_RESERVED: 'Этот адрес зарезервирован системой',
  VALIDATION: 'Проверьте заполненные поля',
  NOT_AUTHORIZED: 'Требуется вход',
  FORBIDDEN: 'Недостаточно прав',
  RATE_LIMITED: 'Слишком много запросов, попробуйте позже',
  IDEMPOTENT_REPLAY: 'Повторный запрос — возвращён результат первой обработки',
}

/** Ошибка домена с HTTP-кодом и машиночитаемым кодом для фронтенда. */
export class DomainError extends Error {
  code: DomainErrorCode
  status: number
  details?: Record<string, any>

  constructor(code: DomainErrorCode, details?: Record<string, any>) {
    super(MESSAGES[code] || code)
    this.name = 'DomainError'
    this.code = code
    this.status = STATUS[code] || 422
    this.details = details
  }
}

/** Бросает ошибку домена; сахар, чтобы не писать `throw new DomainError(...)`. */
export function fail(code: DomainErrorCode, details?: Record<string, any>): never {
  throw new DomainError(code, details)
}

export function domainErrorPayload(error: unknown) {
  if (error instanceof DomainError) {
    return {
      status: error.status,
      body: {
        error: {
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {}),
        },
      },
    }
  }
  return null
}
