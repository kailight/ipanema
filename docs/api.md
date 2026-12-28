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
GET  /api/me/bookings            → брони клиента по всем бизнесам
POST /api/me/bookings/:id/cancel
```

Публичная доступность отдаёт только занятость и цены — без имён и телефонов других
клиентов.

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
POST /api/integrations/amo/:businessId/events
Authorization: Bearer ipn_...
Idempotency-Key: <externalId>
```

```json
{ "externalId": "amo:lead:99123", "type": "booking.status_changed",
  "bookingId": "…", "externalBookingId": "amo:deal:555", "status": "confirmed" }
{ "externalId": "amo:lead:99124", "type": "booking.cancelled",
  "bookingId": "…", "reason": "клиент передумал" }
```

- `Idempotency-Key`/`externalId` уникальны на уровне бизнеса: повтор возвращает сохранённый
  результат первой обработки и ничего не меняет (`inboundEvents`).
- Неизвестный `bookingId` → `404`; попытка изменить завершённую бронь → `409`;
  внешней системе отвечаем тем же телом, чтобы она могла ретраить осмысленно.
- Невалидная подпись → `401`, событие сохраняется в журнале как `rejected` для разбора.

## Имитация внешней системы

В репозитории есть запускаемая имитация amoCRM (`scripts/mock-amo.mjs`): принимает наши
вебхуки, пишет их в журнал, умеет по кнопке или по расписанию подтвердить бронь и отменить
её через наш API. Так двусторонний обмен проверяется целиком, без доступа к реальной
amoCRM. Инструкция — в [`deployment.md`](deployment.md).
