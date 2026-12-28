import type { ID } from './ID'
import type WorkingHours from './WorkingHours'

/** Зал: единица аренды. Все брони и тарифы привязаны к залу. */
export default interface Hall {
  _id?: ID
  businessId: ID
  locationId?: ID | null
  name: string
  /** Вместимость — сколько человек комфортно помещается. */
  capacity?: number
  /** Площадь зала в квадратных метрах. */
  areaM2?: number
  description?: string
  /** Цвет для календаря (HSL или hex), чтобы залы различались визуально. */
  color?: string
  status: 'active' | 'archived'
  /** Рабочие дни и окна доступности; отсутствующий день — зал закрыт. */
  workingHours: WorkingHours[]
  /** Шаг сетки конкретного зала; иначе берётся из бизнеса. */
  slotStepMinutes?: number
  /** Доступен ли зал для самостоятельного онлайн-бронирования. */
  onlineBooking: boolean
  createdAt?: string
  updatedAt?: string
}
