import { connect, db } from '../../../eve-core/server/utils/mongo/!connect'

/**
 * Индексы домена. Создаются один раз при старте процесса. Все составные индексы
 * по тенантным данным начинаются с `businessId` — так изоляция тенантов и
 * скорость запросов совпадают. Исключение — платформенные коллекции без
 * тенанта (`otpCodes`: `{ phone, purpose }`). Уникальный индекс `bookingSlots`
 * физически не даёт создать пересекающиеся брони одного зала (docs/data-model.md).
 *
 * Уникальные ключи, зависящие от клиента (идемпотентность), обязаны входить в
 * состав с `businessId`: иначе ключ одного арендатора столкнётся с ключом
 * другого.
 *
 * Создание идемпотентно: повторный старт не меняет существующие индексы. Если
 * индекс с тем же именем уже есть с другими опциями, он пересоздаётся; устаревшие
 * индексы из `LEGACY_INDEXES` удаляются.
 */
const LEGACY_INDEXES: Array<[string, string]> = [
  // Устаревшие индексы прошлых версий: удаляем по имени перед созданием новых,
  // чтобы старые правила уникальности не сосуществовали с новыми (иначе,
  // например, глобальный `bookings.idempotencyKey` продолжал бы блокировать
  // вставки броней в других тенантах).
  ['bookings', 'idempotency_unique'],
]

const INDEXES: Array<[string, Record<string, 1 | -1>, Record<string, any>]> = [
  ['businesses', { slug: 1 }, { unique: true, name: 'slug_unique' }],
  ['locations', { businessId: 1, name: 1 }, { name: 'business_name' }],

  ['halls', { businessId: 1, status: 1 }, { name: 'business_status' }],

  ['tariffs', { businessId: 1, hallId: 1, priority: -1 }, { name: 'business_hall_priority' }],

  ['bookings', { businessId: 1, hallId: 1, startsAt: 1, endsAt: 1 }, { name: 'hall_window' }],
  ['bookings', { businessId: 1, clientId: 1, startsAt: -1 }, { name: 'client_window', sparse: true }],
  ['bookings', { businessId: 1, status: 1, startsAt: 1 }, { name: 'status_window' }],
  // Ключ идемпотентности задаёт клиент (интеграция), поэтому он уникален в рамках
  // бизнеса: два арендатора со своим «order-1» не мешают друг другу и не видят
  // чужую бронь (docs/api.md, «Идемпотентность»).
  ['bookings', { businessId: 1, idempotencyKey: 1 }, {
    name: 'business_idempotency_unique',
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: 'string' } },
  }],
  ['bookings', { businessId: 1, seriesId: 1 }, { name: 'series' }],

  ['bookingSlots', { businessId: 1, hallId: 1, slotStart: 1 }, { name: 'hall_slot_unique', unique: true }],
  ['bookingSlots', { bookingId: 1 }, { name: 'booking' }],

  ['bookingSeries', { businessId: 1, status: 1 }, { name: 'business_status' }],

  ['businessClients', { businessId: 1, phone: 1 }, { name: 'business_phone' }],
  // Частичный, а не sparse: `accountId` может отсутствовать, но не быть `null`
  // (иначе несколько клиентов без аккаунта считались бы дублями одного ключа).
  ['businessClients', { businessId: 1, accountId: 1 }, {
    name: 'business_account',
    unique: true,
    partialFilterExpression: { accountId: { $type: 'string' } },
  }],

  ['promocodes', { businessId: 1, code: 1 }, {
    name: 'business_code_unique',
    unique: true,
    collation: { locale: 'ru', strength: 2 },
  }],

  ['apiTokens', { tokenHash: 1 }, { name: 'token_unique', unique: true }],
  ['apiTokens', { businessId: 1, status: 1 }, { name: 'business_status' }],

  ['webhookSubscriptions', { businessId: 1, status: 1 }, { name: 'business_status' }],

  ['outboundEvents', { status: 1, nextAttemptAt: 1 }, { name: 'queue' }],
  ['outboundEvents', { businessId: 1, idempotencyKey: 1 }, { name: 'event_unique', unique: true }],

  ['inboundEvents', { businessId: 1, source: 1, externalId: 1 }, { name: 'inbound_unique', unique: true }],

  // Имитация внешней системы (ТЗ 3.5): `mockDeliveries` — принятые вебхуки.
  // Уникальность `{businessId, eventId}` и есть механизм идемпотентности:
  // повторная доставка того же события отсекается базой, а не кодом.
  ['mockSystems', { businessId: 1, kind: 1 }, { name: 'business_kind' }],
  ['mockDeliveries', { businessId: 1, eventId: 1 }, { name: 'delivery_unique', unique: true }],
  ['mockDeliveries', { businessId: 1, receivedAt: -1 }, { name: 'business_recent' }],

  ['eventLog', { businessId: 1, at: -1 }, { name: 'business_recent' }],

  // Контент публичной страницы (ТЗ 3.6.1). Коллекции названы `contentPages` /
  // `contentSections`, чтобы не смешиваться с платформенными `pages`/`sections`
  // (`Source: APP_ID`) из eve-core.
  ['contentPages', { businessId: 1, slug: 1 }, { name: 'business_slug_unique', unique: true }],
  ['contentSections', { businessId: 1, pageId: 1, weight: 1 }, { name: 'page_order' }],

  ['otpCodes', { phone: 1, purpose: 1 }, { name: 'phone_purpose' }],
  ['otpCodes', { expiresAt: 1 }, { name: 'ttl', expireAfterSeconds: 0 }],
]

export default defineNitroPlugin(async () => {
  try {
    await connect()

    for (const [collection, name] of LEGACY_INDEXES) {
      try {
        await db.collection(collection).dropIndex(name)
        console.info(`ipanema-core: устаревший индекс ${collection}.${name} удалён`)
      } catch {
        // Индекса нет — это нормальный случай на чистой базе.
      }
    }

    for (const [collection, spec, options] of INDEXES) {
      try {
        await db.collection(collection).createIndex(spec, options)
      } catch (error: any) {
        // Индекс с тем же именем, но другими опциями (например, добавился
        // `partialFilterExpression`): пересоздаём. Это перестройка индекса, данные
        // не затрагиваются; без этого старый индекс тихо остаётся в базе.
        if (error?.code === 85 || error?.code === 86) {
          await db.collection(collection).dropIndex(options.name)
          await db.collection(collection).createIndex(spec, options)
          console.info(`ipanema-core: индекс ${collection}.${options.name} пересоздан с новыми опциями`)
          continue
        }
        throw error
      }
    }

    console.info(`ipanema-core: индексы домена готовы (${INDEXES.length})`)
  } catch (error: any) {
    console.error('ipanema-core: не удалось создать индексы домена —', error?.message || error)
  }
})
