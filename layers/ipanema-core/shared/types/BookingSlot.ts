import type { ID } from './ID'

/**
 * Резерв сетки зала: одна запись = один занятый слот шага бронирования.
 * Уникальный индекс `{ hallId, slotStart }` делает проверку пересечений
 * атомарной на уровне БД (docs/data-model.md).
 */
export default interface BookingSlot {
  _id?: ID
  businessId: ID
  hallId: ID
  /** Начало слота в UTC, ISO-строка. */
  slotStart: string
  bookingId: ID
}
