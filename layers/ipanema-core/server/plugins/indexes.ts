import { connect, db } from '../../../eve-core/server/utils/mongo/!connect'

/**
 * Индексы домена. Создаются один раз при старте процесса. Все составные
 * индексы начинаются с `businessId` — так изоляция тенантов и скорость
 * запросов совпадают. Уникальный индекс `bookingSlots` физически не даёт
 * создать пересекающиеся брони одного зала (docs/data-model.md).
 *
 * Создание идемпотентно: повторный старт не меняет существующие индексы.
 */
const INDEXES: Array<[string, Record<string, 1 | -1>, Record<string, any>]> = [
  ['businesses', { slug: 1 }, { unique: true, name: 'slug_unique' }],
  ['locations', { businessId: 1, name: 1 }, { name: 'business_name' }],

  ['halls', { businessId: 1, status: 1 }, { name: 'business_status' }],

  ['tariffs', { businessId: 1, hallId: 1, priority: -1 }, { name: 'business_hall_priority' }],

  ['bookings', { businessId: 1, hallId: 1, startsAt: 1, endsAt: 1 }, { name: 'hall_window' }],
  ['bookings', { businessId: 1, clientId: 1, startsAt: -1 }, { name: 'client_window', sparse: true }],
  ['bookings', { businessId: 1, status: 1, startsAt: 1 }, { name: 'status_window' }],
  ['bookings', { idempotencyKey: 1 }, { name: 'idempotency_unique', unique: true, sparse: true }],
  ['bookings', { businessId: 1, seriesId: 1 }, { name: 'series' }],

  ['bookingSlots', { hallId: 1, slotStart: 1 }, { name: 'hall_slot_unique', unique: true }],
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
  ['outboundEvents', { idempotencyKey: 1 }, { name: 'event_unique', unique: true }],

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
