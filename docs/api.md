# API и интеграции

Базовый URL — поддомен бизнеса: `https://<slug>.<домен>/api/...`. Все ответы — JSON,
ошибки — `{ error: { code, message } }` с HTTP-кодом (`400` валидация, `401` не авторизован,
`403` нет прав, `404` не найдено, `409` конфликт/пересечение, `422` бизнес-правило,
`429` лимит запросов).

## Аутентификация

| Способ | Кто использует | Как |
| --- | --- | --- |
| Сессия (cookie `IPN-session`) | админка и клиентский кабинет | обычный вход по телефону |
| API-токен бизнеса (`Authorization: Bearer ipn_...`) | внешние системы | создаётся в админке, права — в рамках одного `businessId` |

Вход по телефону (паролей нет):

```
POST /api/auth/request-code  { phone, purpose: 'client' | 'staff' } → { ok, phone, purpose, devCode }
POST /api/auth/verify        { phone, code, purpose, name? }        → { account, business } (cookie)
GET  /api/session/current    → { account, business, role }           (кто вошёл и есть ли бизнес)
```

В рамках тестового задания код входа задаётся переменной `OTP_FIXED_CODE` (в `.env`/`.env.dev`
это `0000`) и не отправляется по SMS: отправка вынесена в утилиту `sendCode`, которую в
продакшене подключают к провайдеру. Вне прода `request-code` возвращает `devCode`, чтобы
интерфейс подсказал код; без переменной (боевое развёртывание) код случайный и наружу не
отдаётся. Коды хешируются, живут 10 минут, ограничено число попыток и запросов (rate limit).

## Регистрация и настройки бизнеса (ТЗ 3.1)

```
POST /api/business/onboarding { name, slug?, timezone?, currency?, phone?, email?, address?, hallName?, pricePerHour? } → { business, created }
GET  /api/business/current                                                                                             → { account, business, role, counts }
POST /api/business/update     { name?, slug?, timezone?, currency?, defaultPricePerHour?, contacts?, bookingSettings? } → { business, saved }
```

`slug` проверяется на уникальность и зарезервированные имена (`www`, `api`, `admin`).
Онбординг идемпотентен: повторный вызов возвращает уже созданный бизнес (`created: false`).

## Залы, локации, тарифы

```
GET  /api/halls/list
POST /api/halls/save       { id?, name, workingHours, locationId?, capacity?, areaM2?, color?, slotStepMinutes?, onlineBooking? }
POST /api/halls/delete     { id }
GET  /api/locations/list
POST /api/locations/save   { id?, name, address? }
POST /api/locations/delete { id }
GET  /api/tariffs/list
POST /api/tariffs/save     { id?, name, hallId?, daysOfWeek, timeFrom, timeTo, pricePerHour, minDurationMinutes?, priority? }
POST /api/tariffs/delete   { id }
```

`save` создаёт запись без `id` и правит существующую по `id`. Удаление зала снимает его
тарифы, слоты сетки и регулярные серии; прошлые брони остаются в истории.

## Календарь и брони (админ)

```
GET  /api/bookings/calendar?from&to&hallId&includeCancelled   → сетка «залы × дни»
GET  /api/bookings/list?from&to&hallId&clientId&status&paymentStatus&q&limit&offset
POST /api/bookings/create   { hallId, startsAt, endsAt, clientName?, clientPhone?, comment?, promoCode?, status?, paymentStatus? }
POST /api/bookings/move     { id, startsAt, endsAt }
POST /api/bookings/status   { id, status, comment? }
POST /api/bookings/payment  { id, paymentStatus, paidAmount? }
GET  /api/analytics/summary?from&to   → выручка, загрузка, средний чек, отмены
```

`from`/`to` — локальные даты бизнеса `YYYY-MM-DD`; фильтр берёт брони, **пересекающиеся** с
периодом, в таймзоне бизнеса (так же считает календарь). `startsAt`/`endsAt` — в UTC. Занятый
интервал возвращает `409 HALL_BUSY` с `data.details.alternatives` — ближайшими свободными
окнами.

## Регулярные брони и промокоды

```
GET  /api/series/list
POST /api/series/create  { hallId, weekdays: [0..6], timeFrom, durationMinutes, dateFrom, dateUntil? | untilCount?, clientName?, clientPhone?, comment? }
POST /api/series/cancel  { id }
GET  /api/promos/list
POST /api/promos/save    { id?, code, kind: 'percent' | 'fixed', value, ... }
POST /api/promos/delete  { id }
POST /api/promos/validate { code, hallId, startsAt, endsAt }  → { valid, base, discount, total } | { valid: false, reason }
```

Серия разворачивается в конкретные брони; даты, которые не удалось занять, возвращаются в
`conflicts` и не отменяют остальные.

## Клиенты

```
GET  /api/clients/list?q&tag&limit   → карточки с числом броней и выручкой
POST /api/clients/save               { id?, phone, name, note, tags }   (без id — создание, с id — правка)
```

## Редактор контента бизнеса (ТЗ 3.6.1)

```
GET  /api/content/pages/list
POST /api/content/pages/save    { _id?, slug?, title, enabled?, weight? }
POST /api/content/pages/delete  { id }
GET  /api/content/sections/list?pageId
POST /api/content/sections/save    { _id?, pageId?, type?, content?, enabled?, weight? }
POST /api/content/sections/reorder { pageId, ids: [..] }
POST /api/content/sections/delete  { id }
```

Страницы и блоки хранятся в `contentPages` / `contentSections` и отбираются по `businessId`.
Страница `home` — публичная страница брони: её слаг не меняется и её нельзя удалить. Типы
блоков: `hero`, `about`, `contacts`, `gallery`, `faq`; содержимое чистится по реестру
`shared/data/contentSections.ts`.

## Публичная часть (ТЗ 3.4)

```
GET  /b/:slug                    → страница бизнеса (SSR)
GET  /api/public/business        → бизнес, активные залы, локации
GET  /api/public/content         → секции публичной страницы бизнеса
GET  /api/public/availability?hallId&date&durationMinutes   → свободные окна и цена за окно
POST /api/public/price           { hallId, startsAt, endsAt, promoCode? } → цена с промокодом (без 422)
POST /api/public/book            { hallId, startsAt, endsAt, clientName, clientPhone, comment?, promoCode?, idempotencyKey? }
GET  /api/public/demo-logins     → демо-доступы для подсказки на входе (вне прода)
GET  /api/client/bookings        → брони клиента (все бизнесы или один)
POST /api/client/cancel          { id }   → самостоятельная отмена по сроку из настроек
```

Публичная доступность отдаёт только занятость и цены — без имён и телефонов других
клиентов. `POST /api/public/book` без входа определяет клиента по телефону (карточка
заводится автоматически), со входом — привязывает бронь к аккаунту; занятое время даёт
`409` с `alternatives`.

## Публичный API по токену (ТЗ 3.5)

```
GET  /api/v1/availability?date&hallId&durationMinutes   → свободные окна
GET  /api/v1/bookings?from&to&hallId&status&externalId&limit&offset
POST /api/v1/bookings  { idempotencyKey, hallId, startsAt, endsAt, clientName, clientPhone, comment?, promoCode?, externalId? }
```

`idempotencyKey` обязателен и уникален **в рамках бизнеса**: повтор с тем же ключом вернёт
ту же бронь (`replay: true`), а ключи разных арендаторов не мешают друг другу.

### Кабинет клиента: `?business` вместо «двух» endpoint'ов

`GET /api/client/bookings` обслуживает оба режима кабинета одной ручкой:

- **без параметра** — брони клиента по всем компаниям (основной домен платформы); в ответе
  каждая бронь помечена своим бизнесом и залом, плюс приходит список `businesses`;
- **с `?business=<slug>`** — только брони указанного бизнеса (поддомен студии).

Клиент находится по `accountId` и телефону аккаунта через все карточки `businessClients`,
поэтому ему не нужно заводить отдельный вход под каждую студию. Можно использовать **любой
из режимов или оба** — это решение развёртывания: только поддомены → однобизнесовый
кабинет, есть общий домен → показываем сразу все брони.

## Интеграции в кабинете (ТЗ 3.5)

```
GET  /api/integrations/tokens
POST /api/integrations/token-create      { name }                 → { token, prefix, name }  (токен виден один раз)
POST /api/integrations/token-revoke      { id }
GET  /api/integrations/subscriptions
POST /api/integrations/subscription-save { id?, url, events, status?, secret? }  → { subscription, secret }  (секрет виден один раз)
POST /api/integrations/subscription-delete { id }
POST /api/integrations/subscription-test { id }                   → тестовая доставка
GET  /api/integrations/events?limit       → { outbound, inbound, log }
```

## Исходящие вебхуки (ТЗ 3.5)

События: `booking.created`, `booking.updated`, `booking.cancelled`, `booking.payment_changed`.

```http
POST <подписанный URL>
X-IPN-Event: booking.created
X-IPN-Delivery: evt_7f3c...
X-IPN-Signature: sha256=<HMAC-SHA256(тело, secret)>
Idempotency-Key: evt_7f3c...
```

```json
{
  "id": "evt_7f3c...",
  "type": "booking.created",
  "at": "2026-12-28T19:00:00Z",
  "businessId": "...",
  "booking": { "id": "...", "hallId": "...", "startsAt": "...", "endsAt": "...",
               "status": "confirmed", "price": { "total": 150000, "currency": "RUB" },
               "client": { "name": "...", "phone": "..." } }
}
```

Надёжность доставки:

- событие пишется в `outboundEvents` **в той же операции**, что и изменение брони
  (нет ситуации «бронь есть, события нет»);
- воркер забирает `pending`-события и отправляет их с таймаутом;
- не-2xx, таймаут и сетевые ошибки — повтор с возрастающей задержкой
  (1м, 5м, 30м, 2ч, 12ч; попытки видны в журнале), после исчерпания — `dead`;
- `Idempotency-Key` = id события: получатель может безопасно игнорировать повторы;
- подпись проверяется получателем, секрет — только у бизнеса и в подписке.

## Входящие события (ТЗ 3.5)

```
POST /api/hooks/inbound
Authorization: Bearer ipn_...
```

```json
{ "externalId": "amo:lead:99124", "type": "booking.cancelled",
  "payload": { "bookingId": "…" } }
{ "externalId": "amo:lead:99123", "type": "booking.updated",
  "payload": { "bookingId": "…", "startsAt": "2026-12-29T19:00:00Z", "endsAt": "2026-12-29T21:00:00Z" } }
```

- Токен доступа определяет бизнес: внешняя система может трогать только свой тенант.
- `externalId` уникален на уровне бизнеса (`inboundEvents {businessId, source, externalId}`):
  повтор возвращает `{ "duplicate": true }` и не меняет бронь второй раз.
- Типы: `ping` (проверка токена), `booking.cancelled`, `booking.payment_changed`/`booking.paid`,
  `booking.updated` (`startsAt`/`endsAt` — перенос, `status` — смена статуса).
- Неизвестный `bookingId` или нечего менять → запись со статусом `rejected` в журнале
  `inboundEvents`; ошибка применения → `failed`; успех → `processed`.

## Имитация внешней системы (ТЗ 3.5)

Имитация живёт в кабинете — страница `/dashboard/amo-emu` (под владельцем бизнеса). Она
играет роль чужой CRM и позволяет проверить двусторонний обмен без доступа к реальной
amoCRM.

```
GET  /api/amo/state     → настройки имитации, подписка, журналы (принятые вебхуки,
                          исходящие доставки, обратные вызовы)
POST /api/amo/send      → имитация зовёт API платформы: POST /api/hooks/inbound с токеном
POST /api/amo/reset     → очистка журнала принятых вебхуков
POST /api/amo/webhook   → приёмник вебхуков платформы (без сессии, только подпись)
```

- `POST /api/amo/webhook` проверяет `x-ipn-signature` (`sha256=HMAC-SHA256(тело, секрет
  подписки)`) по каждому активному секрету и отсекает повтор уникальным индексом
  `mockDeliveries {businessId, eventId}` — ответ `{ "duplicate": true }` без новой записи.
  Подпись не совпала → `401`, тело не JSON → `400`.
- `POST /api/amo/send` показывает идемпотентность в обратную сторону: тот же внешний id
  возвращает `duplicate: true`.
- Адрес приёмника, токен и секрет лежат в `mockSystems` и создаются `pnpm seed`
  (`AMO_BASE_URL` / `AMO_RECEIVE_URL` переопределяют адреса).
