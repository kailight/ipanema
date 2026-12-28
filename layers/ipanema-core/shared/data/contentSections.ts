import type { ContentSectionContent, ContentSectionType } from '../types/ContentSection'

/**
 * Реестр блоков публичной страницы (ТЗ 3.6.1).
 *
 * Один список описывает и редактор, и сервер: редактор по нему рисует поля,
 * сервер — проверяет тип и чистит содержимое. Поэтому подписи живут здесь, а не
 * дублируются в интерфейсе.
 */
export type ContentFieldKind = 'text' | 'textarea' | 'url' | 'lines' | 'pairs'

export interface ContentFieldDefinition {
  key: keyof ContentSectionContent
  label: string
  kind: ContentFieldKind
  placeholder?: string
}

export interface ContentSectionDefinition {
  type: ContentSectionType
  /** Название блока в списке и в редакторе. */
  title: string
  /** Пояснение для редактора: что этот блок показывает. */
  hint: string
  icon: string
  /** Поля блока. `lines` — список строк, `pairs` — список пар «вопрос/ответ». */
  fields: ContentFieldDefinition[]
}

export const CONTENT_SECTION_DEFINITIONS: ContentSectionDefinition[] = [
  {
    type: 'hero',
    title: 'Обложка',
    hint: 'Заголовок и подзаголовок над формой брони.',
    icon: 'mdi:image-outline',
    fields: [
      { key: 'title', label: 'Заголовок', kind: 'text', placeholder: 'Название зала или студии' },
      { key: 'subtitle', label: 'Подзаголовок', kind: 'textarea', placeholder: 'Пара слов о студии' },
      { key: 'imageUrl', label: 'Фоновое изображение', kind: 'url', placeholder: 'https://…' },
    ],
  },
  {
    type: 'about',
    title: 'О нас',
    hint: 'Текстовый блок с рассказом о студии.',
    icon: 'mdi:information-outline',
    fields: [
      { key: 'title', label: 'Заголовок', kind: 'text', placeholder: 'О студии' },
      { key: 'text', label: 'Текст', kind: 'textarea', placeholder: 'Что важно рассказать клиентам' },
    ],
  },
  {
    type: 'contacts',
    title: 'Контакты',
    hint: 'Адрес, телефон и часы работы в шапке страницы.',
    icon: 'mdi:map-marker-outline',
    fields: [
      { key: 'title', label: 'Заголовок', kind: 'text', placeholder: 'Контакты' },
      { key: 'phone', label: 'Телефон', kind: 'text', placeholder: '+7 999 000-00-00' },
      { key: 'email', label: 'E-mail', kind: 'text', placeholder: 'hello@example.com' },
      { key: 'address', label: 'Адрес', kind: 'text', placeholder: 'Город, улица, дом' },
      { key: 'hours', label: 'Часы работы', kind: 'text', placeholder: 'Ежедневно 09:00–23:00' },
    ],
  },
  {
    type: 'gallery',
    title: 'Галерея',
    hint: 'Фотографии залов или студии.',
    icon: 'mdi:image-multiple-outline',
    fields: [
      { key: 'title', label: 'Заголовок', kind: 'text', placeholder: 'Наши залы' },
      { key: 'images', label: 'Ссылки на фото', kind: 'lines', placeholder: 'https://…' },
    ],
  },
  {
    type: 'faq',
    title: 'Вопросы и ответы',
    hint: 'Частые вопросы клиентов.',
    icon: 'mdi:comment-question-outline',
    fields: [
      { key: 'title', label: 'Заголовок', kind: 'text', placeholder: 'Частые вопросы' },
      { key: 'items', label: 'Вопросы', kind: 'pairs' },
    ],
  },
]

export const CONTENT_SECTION_TYPES: ContentSectionType[] = CONTENT_SECTION_DEFINITIONS.map(item => item.type)

export function contentSectionDefinition(type: ContentSectionType): ContentSectionDefinition | undefined {
  return CONTENT_SECTION_DEFINITIONS.find(item => item.type === type)
}

/** Пустое содержимое блока: редактор начинает с него, когда блок только добавили. */
export const EMPTY_CONTENT_SECTION: ContentSectionContent = {
  title: '',
  subtitle: '',
  text: '',
  imageUrl: '',
  phone: '',
  email: '',
  address: '',
  hours: '',
  images: [],
  items: [],
}
