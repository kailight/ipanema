import type { ContentSectionContent, ContentPage, ContentSection, ContentSectionType } from '#types'
import { contentSectionDefinition, CONTENT_SECTION_TYPES } from '../../shared/data/contentSections'
import { db } from '../../../eve-core/server/utils/mongo/!connect'
import { cleanText, sid } from './ids'

/**
 * Общие операции над контентом публичного сайта бизнеса.
 *
 * Контент тенант-специфичен, поэтому каждая выборка идёт с `businessId`, а
 * страницы и блоки платформы eve-core (коллекции `pages`/`sections` с
 * `Source: APP_ID`) живут отдельно — у них свои имена коллекций, и пересечься
 * они не могут даже случайно.
 */
export const CONTENT_PAGES = 'contentPages'
export const CONTENT_SECTIONS = 'contentSections'

/** Слаг главной страницы: на ней живёт форма брони, её нельзя удалить. */
export const HOME_PAGE_SLUG = 'home'

const MAX_LIST_ITEMS = 12
const MAX_FAQ_ITEMS = 20

export function isContentSectionType(value: any): value is ContentSectionType {
  return CONTENT_SECTION_TYPES.includes(value)
}

/**
 * Чистит содержимое блока по его типу: лишние поля отбрасываются, строкам
 * режется длина. Так блок одного типа не может принести поля другого.
 */
export function sanitizeSectionContent(type: ContentSectionType, input: any): ContentSectionContent {
  const raw = input && typeof input === 'object' ? input : {}
  const content: ContentSectionContent = {}

  for (const field of contentSectionDefinition(type)?.fields || []) {
    if (field.kind === 'lines') {
      const list = Array.isArray(raw[field.key]) ? raw[field.key] : []
      content.images = list
        .map((item: any) => cleanText(item, 500))
        .filter(Boolean)
        .slice(0, MAX_LIST_ITEMS)
      continue
    }

    if (field.kind === 'pairs') {
      const list = Array.isArray(raw[field.key]) ? raw[field.key] : []
      content.items = list
        .map((item: any) => ({
          question: cleanText(item?.question, 300),
          answer: cleanText(item?.answer, 1200),
        }))
        .filter(item => item.question || item.answer)
        .slice(0, MAX_FAQ_ITEMS)
      continue
    }

    const limit = field.kind === 'textarea' ? 2000 : 300
    ;(content as Record<string, any>)[field.key] = cleanText(raw[field.key], limit)
  }

  return content
}

/** Представление страницы для интерфейса: id строкой, без служебных полей. */
export function contentPageSummary(page: ContentPage, sectionsCount = 0) {
  return {
    _id: sid(page._id),
    slug: page.slug,
    title: page.title,
    enabled: page.enabled !== false,
    weight: Number(page.weight || 0),
    sectionsCount,
    isHome: page.slug === HOME_PAGE_SLUG,
  }
}

/** Представление блока для интерфейса. */
export function contentSectionSummary(section: ContentSection) {
  return {
    _id: sid(section._id),
    pageId: String(section.pageId),
    type: section.type,
    enabled: section.enabled !== false,
    weight: Number(section.weight || 0),
    content: section.content || {},
  }
}

/** Главная страница бизнеса; создаётся, если её ещё нет (после старого сида). */
export async function ensureHomePage(businessId: string): Promise<ContentPage> {
  const existing = await db.collection(CONTENT_PAGES)
    .findOne({ businessId, slug: HOME_PAGE_SLUG }) as unknown as ContentPage | null
  if (existing) return existing

  const now = new Date().toISOString()
  const doc: ContentPage = {
    businessId,
    slug: HOME_PAGE_SLUG,
    title: 'Главная',
    enabled: true,
    weight: 0,
    createdAt: now,
    updatedAt: now,
  }
  const inserted = await db.collection(CONTENT_PAGES).insertOne(doc as any)
  return { ...doc, _id: sid(inserted.insertedId) as any }
}
