import type { ID } from './ID'

/**
 * Блок публичной страницы бизнеса. Секции тенант-специфичны: у каждого бизнеса
 * свой набор, поэтому `businessId` обязателен, а `pageId` привязывает блок к
 * странице (сейчас публичная страница одна — `home`).
 */
export type ContentSectionType = 'hero' | 'about' | 'contacts' | 'gallery' | 'faq'

/** Хранимое содержимое блока. Заполняется только подходящими для типа полями. */
export interface ContentSectionContent {
  title?: string
  subtitle?: string
  text?: string
  imageUrl?: string
  phone?: string
  email?: string
  address?: string
  hours?: string
  /** Адреса изображений галереи. */
  images?: string[]
  /** Пары «вопрос — ответ» для блока FAQ. */
  items?: Array<{ question: string, answer: string }>
}

export default interface ContentSection {
  _id?: ID
  businessId: string
  pageId: string
  type: ContentSectionType
  enabled: boolean
  /** Порядок вывода на странице: меньше — выше. */
  weight: number
  content: ContentSectionContent
  createdAt?: string
  updatedAt?: string
}
