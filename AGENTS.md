# Ipanema

Прототип SaaS-платформы для сервисного бизнеса. Первый модуль — аренда помещений:
залы, расписание, календарь бронирований, тарифная сетка, клиентское онлайн-бронирование,
интеграции (API + webhooks). Решение тестового задания — см. [`README.md`](README.md).

## Факты проекта

- **Разработка:** `pnpm dev` → `http://localhost:3021` (`.env.dev`); сборка и прод — `.env`.
- **Стек:** Nuxt 4 (SSR) + Pinia + MongoDB + Pug/Stylus.
- **База:** `ipanema` на `mongodb://127.0.0.1:27017`; `APP_ID=IPN` размечает
  `configs` / `pages` / `sections`.
- **Слои:**
  - `layers/eve-ui` (дизайн-система) и `layers/eve-core` (платформа: аккаунты, сессии,
    конфиг, страницы, реестр модулей) — **копии** из `C:\dev\somatrix`. Синхронизируются
    вручную; править другие репозитории отсюда нельзя.
  - `layers/ipanema-core` — доменный слой: бизнесы, залы, тарифы, брони, интеграции.
    Планируется; бизнес-логика живёт только здесь.
- **Версия eve-core:** `0.2.1` в `layers/eve-core/shared/version.ts`, история — в
  `layers/eve-core/CHANGELOG.md`, работающая копия отвечает на `/api/eve-core/version`.
- **Безопасность:** `securityLevel: 9` (scrypt, серверные сессии в `sessions`, HTTP-only
  cookie `IPN-session`). Понижать уровень запрещено.
- **Репозиторий публичный** (`git@github.com:kailight/ipanema.git`): секретов, боевых
  ключей и токенов в коде и конфигах быть не должно.

## Правила архитектуры

- Доменная логика — только в `layers/ipanema-core`; приложение (`app/`) отвечает за
  страницы, публичные тексты и брендинг.
- Слои `eve-*` остаются доменно-нейтральными: никаких залов, тарифов и броней в них.
- `businessId` берётся **из контекста запроса** (поддомен), а не из тела или query.
  Никогда не доверяем присланным `businessId`, `accountId`, `role`.
- Все выборки доменных коллекций фильтруются по `businessId`; составные индексы начинаются
  с него.
- Модули регистрируются в реестре `eveModules` (`enabled` + `installStatus`); выключенный
  модуль не отдаёт маршруты и карточки в админке.

## Документация

Точка входа — [`README.md`](README.md). Дальше: [`docs/requirements.md`](docs/requirements.md),
[`docs/architecture.md`](docs/architecture.md), [`docs/data-model.md`](docs/data-model.md),
[`docs/business-logic.md`](docs/business-logic.md), [`docs/api.md`](docs/api.md),
[`docs/deployment.md`](docs/deployment.md), [`docs/bukza-migration.md`](docs/bukza-migration.md),
[`docs/ai-usage.md`](docs/ai-usage.md), [`docs/time-log.md`](docs/time-log.md).

Документация ведётся по-русски и обновляется вместе с кодом: изменение поведения без
правки документации считается незавершённой работой.

## Соглашения

- Шаблоны — Pug, стили — Stylus, селекторы scoped и классовые; инлайн-стили только для
  мелких вычисляемых значений.
- Интерфейс — на существующих примитивах `eve-ui`, без новых UI-фреймворков
  (никаких React, Tailwind и utility-first CSS).
- Вёрстка мобильная сначала, крупные брейкпоинты уточняют.
- Язык интерфейса и документации — только русский.

## Подводные камни

- eve-core пишет в лог `The site is not configured`, пока в `configs` нет документа с
  `Source: 'IPN'`; сам сервер при этом работает с пустым конфигом.
- Persisted-сторы Pinia используют префикс `IPN-` в cookie: очистка cookie разлогинивает.
- `pnpm seed` перезаписывает демо-данные — не запускать на данных, которые нужно сохранить.
