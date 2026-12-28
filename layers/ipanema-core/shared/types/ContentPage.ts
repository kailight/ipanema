import type { ID } from './ID'

/**
 * Страница публичного сайта бизнеса. У демо-бизнеса одна страница — `home`:
 * на ней живёт форма брони и контентные блоки. Слаг `home` считается главной:
 * её нельзя удалить, и именно её отдаёт `public/content`.
 */
export default interface ContentPage {
  _id?: ID
  businessId: string
  slug: string
  title: string
  enabled: boolean
  weight: number
  createdAt?: string
  updatedAt?: string
}
