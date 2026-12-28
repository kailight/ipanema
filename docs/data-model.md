# Модель данных

Одна база MongoDB `ipanema`. Платформенные коллекции приходят из `eve-core`, доменные —
из `ipanema-core`. В каждом доменном документе есть `businessId`: это и есть граница
изоляции компаний.

## Платформенные коллекции (`eve-core`)

| Коллекция | Назначение |
| --- | --- |
| `accounts` | Аккаунты платформы: сотрудники и клиенты. `phone` — идентификатор входа, `role`, `businessId` у сотрудников |
| `sessions` | Серверные сессии (`securityLevel: 9`): `token` (уникальный), `expires_at` (TTL-индекс) |
| `configs` | Конфигурация развёртывания (`Source: 'IPN'`): название платформы, контакты, языки по умолчанию |
| `languages`, `pages`, `sections` | Публичный контент платформы (`Source: 'IPN'`) |
| `eveModules` | Реестр модулей: `id`, `enabled`, `installStatus`, `requiredApps` |
| `otpCodes` | Одноразовые коды входа: `phone`, `codeHash`, `purpose`, `attempts`, `expiresAt` (TTL-индекс) |

## Доменные коллекции (`ipanema-core`)

### businesses — компания (тенант)

```js
{
  _id, slug,                 // slug — уникальный, из него собирается поддомен
  name, status: 'active',    // черновик до завершения онбординга
  ownerAccountId,
  timezone: 'Europe/Moscow',
  currency: 'RUB',
  contacts: { phone, email, address },
  bookingSettings: { minDurationMinutes, maxDurationMinutes, slotStepMinutes, bufferMinutes },
  defaultPricePerHour,       // цена для минут, не покрытых тарифами
  onboarding: { completedAt, steps: [...] },
  createdAt, updatedAt
}
```

Индексы: `{ slug: 1 } unique`, `{ ownerAccountId: 1 }`.

### locations — локация (необязательна, ТЗ 3.6)

`{ _id, businessId, name, address, timezone }` · индекс `{ businessId: 1, name: 1 }`.

### halls — зал

```js
{
  _id, businessId, locationId,
  name, capacity, description, color,    // color — для календаря
  status: 'active',
  workingHours: [ { weekday: 0..6, from: '08:00', to: '22:00' } ],
  slotStepMinutes: 30,                   // шаг сетки в календаре
  createdAt, updatedAt
}
```

Индекс: `{ businessId: 1, status: 1 }`.

### tariffs — правила тарификации

```js
{
  _id, businessId,
  hallId: null,              // null — правило для всех залов бизнеса
  name, priority: 0,         // выше priority — приоритетнее
  daysOfWeek: [0..6],        // пустой массив — все дни
  timeFrom: '08:00', timeTo: '22:00',
  pricePerHour: 150000,      // в минорных единицах (копейки), целое
  minDurationMinutes: 60,
  validFrom, validTo         // необязательный период действия
}
```

Индекс: `{ businessId: 1, hallId: 1, priority: -1 }`. Правила не пересекаются по времени
внутри одного приоритета — это проверяется при сохранении.

### bookings — бронь

```js
{
  _id, businessId, hallId, locationId,
  startsAt, endsAt, durationMinutes,     // UTC, минуты считаются по таймзоне бизнеса
  clientId,                              // accountId или null, если бронь создал админ
  clientName, clientPhone,
  status: 'new' | 'confirmed' | 'cancelled' | 'completed' | 'no_show',
  source: 'admin' | 'client' | 'api' | 'recurring',
  price: { total, currency, breakdown: [ { tariffId, from, to, minutes, amount } ] },
  paymentStatus: 'unpaid' | 'partial' | 'paid' | 'refunded',
  paidAmount, promo: { code, discount } | null,
  seriesId,                              // ссылка на регулярную серию
  comment, createdBy, externalId,        // externalId — id во внешней системе
  history: [ { at, by, action, payload } ]
}
```

Индексы:

- `{ businessId: 1, hallId: 1, startsAt: 1, endsAt: 1 }` — календарь и проверка пересечений;
- `{ businessId: 1, clientId: 1, startsAt: -1 }` — «мои брони» клиента;
- `{ businessId: 1, status: 1, startsAt: 1 }` — отчёты и фоновые задачи.

### bookingSlots — резерв сетки (защита от пересечений)

```js
{ _id, businessId, hallId, slotStart, bookingId }
```

Индекс: `{ hallId: 1, slotStart: 1 } unique`. Одна бронь занимает диапазон слотов по
`slotStepMinutes`; вставка пачки слотов одним `insertMany({ ordered: true })` делает
проверку пересечений атомарной на уровне БД: конфликт откатывает всю бронь целиком. При
отмене брони её слоты удаляются — это и есть «автоматическое освобождение времени» из
ТЗ 3.2.6.

### bookingSeries — регулярные брони

`{ _id, businessId, hallId, weekdays: [..], timeFrom, durationMinutes, dateFrom, dateUntil,
untilCount, status, createdBy, generatedCount, conflicts: [...] }`
· индекс `{ businessId: 1, status: 1 }`.

### businessClients — клиентская база бизнеса

`{ _id, businessId, accountId, phone, name, note, tags: [], visitsCount, lastVisitAt }`
· индексы `{ businessId: 1, accountId: 1 } unique`, `{ businessId: 1, phone: 1 }`.
Аккаунт один на платформу, а карточка клиента — своя у каждого бизнеса: так клиент
бронирует в разных компаниях, а компании не видят лишнего (ТЗ 3.4.5).

### promocodes — промокоды

`{ _id, businessId, code, kind: 'percent' | 'fixed', value, hallIds: [], minDurationMinutes,
maxDiscount, validFrom, validUntil, maxUses, usedCount, status }`
· индекс `{ businessId: 1, code: 1 } unique`.

### webhookSubscriptions — подписки на события

`{ _id, businessId, url, secret, events: ['booking.created', ...], status, createdAt }`
· индекс `{ businessId: 1, status: 1 }`.

### outboundEvents — исходящая очередь (журнал + доставка)

```js
{
  _id, businessId, type,                 // booking.created | updated | cancelled
  bookingId, payload, subscriptionId,
  idempotencyKey,                        // уникальный ключ события для внешней системы
  status: 'pending' | 'delivered' | 'failed' | 'dead',
  attempts, nextAttemptAt, lastError, lastStatusCode, deliveredAt
}
```

Индексы: `{ status: 1, nextAttemptAt: 1 }` (выборка воркером),
`{ idempotencyKey: 1 } unique` (защита от дублей на стороне платформы).

### inboundEvents — входящие события

`{ _id, businessId, source: 'amo', externalId, type, payload, status: 'processed' | 'rejected' |
'failed', result, receivedAt, processedAt }`
· индекс `{ businessId: 1, source: 1, externalId: 1 } unique` — повторный вебхук с тем же
`externalId` не выполняется второй раз, а возвращает сохранённый результат.

### eventLog — журнал для интерфейса интеграций

Облегчённая витрина для страницы «Интеграции»: `{ businessId, direction: 'out' | 'in', type,
status, bookingId, message, at }` · индекс `{ businessId: 1, at: -1 }`.

### contentPages / contentSections — контент публичной страницы (ТЗ 3.6.1)

Свой простой редактор страницы бизнеса («Simple ipanema editor»). Коллекции названы
`contentPages` и `contentSections`, а не `pages`/`sections`, чтобы не смешиваться с
платформенным контентом `eve-core` (тот размечается `Source: APP_ID`).

```js
contentPages    { _id, businessId, slug, title, enabled, weight, createdAt, updatedAt }
contentSections { _id, businessId, pageId, type, enabled, weight, content, createdAt, updatedAt }
```

- `type` — один из блоков: `hero` (обложка), `about` (о нас), `contacts` (контакты),
  `gallery` (галерея), `faq` (вопросы и ответы). Каждому типу набор полей задаёт реестр
  `shared/data/contentSections.ts`, по нему же сервер чистит содержимое.
- Главная страница — `slug: 'home'`: на ней живёт форма брони, её нельзя удалить
  и нельзя выключить.
- Интерфейс редактора — две страницы кабинета: `/dashboard/pages` показывает список
  страниц (включена/выключена, число блоков), а блоки одной страницы правятся на
  `/dashboard/page/<slug>/sections` (добавить, изменить, переставить, удалить).
- Индексы: `contentPages { businessId: 1, slug: 1 }` unique,
  `contentSections { businessId: 1, pageId: 1, weight: 1 }`.

## Целостность данных

- Уникальные идемпотентные ключи вместо «надеемся, что не пришло дважды».
- Резерв слотов (`bookingSlots`) не даёт создать пересечение даже при одновременных запросах.
- Отмена брони — soft-delete (`status: 'cancelled'`) плюс освобождение слотов: история
  сохраняется для аналитики и аудита.
- Все изменения брони проходят через одну серверную функцию, которая одновременно пишет
  `history`, журнал интеграций и событие в `outboundEvents`.
