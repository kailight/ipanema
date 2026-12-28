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

Вход по телефону:

```
POST /api/auth/otp/request   { phone }                → { ok: true, expiresIn: 300 }
POST /api/auth/otp/verify    { phone, code }          → { account, token } (cookie)
POST /api/auth/signOut                                → { ok: true }
```

В рамках тестового задания код всегда `0000` и не отправляется по SMS: отправка вынесена в
утилиту `sendCode`, которую в продакшене подключают к провайдеру. Коды хешируются, живут
5 минут, ограничено число попыток и запросов (rate limit).

## Регистрация бизнеса (ТЗ 3.1)

```
POST /api/business/signUp     { phone, code, name, slug }   → { business, account }
POST /api/business/onboarding { locationName, workingHours, currencies... }
GET  /api/business/current                                   → { business, onboarding }
```

`slug` проверяется на уникальность и зарезервированные имена (`www`, `api`, `admin`).

## Залы и расписание

```
GET    /api/business/halls
POST   /api/business/halls                { name, locationId, workingHours, ... }
PATCH  /api/business/halls/:id
DELETE /api/business/halls/:id            (soft-delete, активные брони не затрагиваются)
GET    /api/business/tariffs
POST   /api/business/tariffs
PATCH  /api/business/tariffs/:id
DELETE /api/business/tariffs/:id
```

## Календарь и брони (админ)

```
GET  /api/calendar?from&to&hallIds   → слоты по всем залам, флаг занятости, цена
POST /api/bookings                   { hallId, startsAt, durationMinutes, clientId? }
PATCH /api/bookings/:id              { startsAt?, durationMinutes?, status?, paymentStatus? }
POST /api/bookings/:id/cancel        { reason? }
GET  /api/bookings/:id               → бронь с историей
POST /api/bookings/series            { hallId, weekdays, timeFrom, durationMinutes, dateUntil }
GET  /api/analytics/summary?from&to  → выручка, загрузка, средний чек, отмены
```

Создание брони возвращает `409` с полем `alternatives` (ближайшие свободные окна), если
интервал занят.

## Публичная часть (ТЗ 3.4)

```
GET  /b/:slug                    → страница бизнеса (SSR)
GET  /api/public/halls           → залы, рабочие часы
GET  /api/public/availability?hallId&date   → свободные окна и цена за окно
POST /api/public/bookings        { hallId, startsAt, durationMinutes, name, phone, promoCode? }
GET  /api/client/bookings        → брони клиента (все бизнесы или один)
POST /api/client/cancel          { id }        → самостоятельная отмена по сроку из настроек
```

Публичная доступность отдаёт только занятость и цены — без имён и телефонов других
клиентов.

### Кабинет клиента: `?business` вместо «двух» endpoint'ов

`GET /api/client/bookings` обслуживает оба режима кабинета одной ручкой:

- **без параметра** — брони клиента по всем компаниям (основной домен платформы); в ответе
  каждая бронь помечена своим бизнесом и залом, плюс приходит список `businesses`;
- **с `?business=<slug>`** — только брони указанного бизнеса (поддомен студии).

Клиент находится по `accountId` и телефону аккаунта через все карточки `businessClients`,
поэтому ему не нужно заводить отдельный вход под каждую студию. Можно использовать **любой
из режимов или оба** — это решение развёртывания: только поддомены → однобизнесовый
кабинет, есть общий домен → показываем сразу все брони.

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
