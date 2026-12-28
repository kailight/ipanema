# Ipanema — SaaS-платформа для сервисного бизнеса

Прототип многопользовательской (multi-tenant) SaaS-платформы для автоматизации сервисного
бизнеса. Первый модуль — **управление арендой помещений** (замена Bukza): залы, расписание,
календарь бронирований, тарифная сетка, клиентское онлайн-бронирование и интеграции
(API + webhooks).

Это решение тестового задания на позицию Hands-on CTO / Tech Lead. Формулировка требований
своими словами и карта их покрытия — в [`docs/requirements.md`](docs/requirements.md)
(текст самого задания в публичный репозиторий не выкладывается).

**Статус:** скелет приложения поднят (Nuxt 4 + слои `eve-ui` / `eve-core`, порт 3021).
Доменный слой `ipanema-core` и модуль аренды — в работе.

---

## Содержание документации

Этот файл — точка входа во всю документацию проекта.

| Документ | Что внутри |
| --- | --- |
| [`docs/requirements.md`](docs/requirements.md) | Требования ТЗ своими словами и их покрытие |
| [`docs/architecture.md`](docs/architecture.md) | Архитектура: стек, слои, модульность, мультитенантность, изоляция данных |
| [`docs/data-model.md`](docs/data-model.md) | Коллекции MongoDB, поля, индексы, целостность данных |
| [`docs/api.md`](docs/api.md) | REST API и webhooks: контракты, идемпотентность, повторные доставки |
| [`docs/business-logic.md`](docs/business-logic.md) | Бизнес-правила: бронирования, пересечения, тарифы и расчёт стоимости |
| [`docs/bukza-migration.md`](docs/bukza-migration.md) | Переход с Bukza без остановки процессов, сроки и ресурсы |
| [`docs/deployment.md`](docs/deployment.md) | Docker, nginx, pm2, MongoDB, поддомены клиентов |
| [`docs/ai-usage.md`](docs/ai-usage.md) | Какие ИИ-инструменты использовались и как |
| [`docs/time-log.md`](docs/time-log.md) | Фактическое время работы по этапам |

Служебные документы для агентов: [`AGENTS.md`](AGENTS.md).

---

## Стек

| Слой | Решение |
| --- | --- |
| Рантайм | Node.js LTS, pnpm, pm2 |
| Фронтенд | Nuxt 4 (SSR) + Vue 3, шаблоны Pug, стили Stylus |
| Состояние | Pinia (persisted), собственные сторы слоя `eve-core` |
| Бэкенд | Nitro (server/api), MongoDB 6 через официальный драйвер |
| Дизайн-система | `layers/eve-ui` — токены и примитивы (копия из Somatrix) |
| Платформа | `layers/eve-core` — аккаунты, сессии, конфиг, страницы/секции, модули |
| Домен | `layers/ipanema-core` — бизнесы, залы, тарифы, бронирования, интеграции |
| Инфраструктура | Docker + nginx (поддомены клиентов) + MongoDB |

Почему так — в [`docs/architecture.md`](docs/architecture.md).

---

## Быстрый старт

```bash
pnpm install
pnpm seed          # демо-бизнес: 30 залов, тарифы, бронирования, тестовые входы
pnpm dev           # http://localhost:3021
```

- Конфиг разработки — `.env.dev` (используется `pnpm dev`), прод — `.env`.
- БД: `ipanema` на `mongodb://127.0.0.1:27017`; `APP_ID=IPN` размечает
  `configs` / `pages` / `sections`.
- `securityLevel: 9`: scrypt-хеши паролей, серверные сессии в `sessions`,
  HTTP-only cookie `IPN-session`. Понижать уровень запрещено.

Демо-доступы, поддомены и подготовка окружения — в [`docs/deployment.md`](docs/deployment.md).

---

## Покрытие требований ТЗ

| Раздел ТЗ | Что сделано | Где смотреть |
| --- | --- | --- |
| 3.1 Регистрация бизнеса | в работе | `docs/api.md`, `app/pages/onboarding` |
| 3.2 Календарь бронирований | план | `docs/business-logic.md` |
| 3.3 Тарифная сетка | план | `docs/business-logic.md` |
| 3.4 Клиентская часть | план | `docs/api.md` |
| 3.5 Интеграции | план | `docs/api.md` |
| 3.6 Доп. функционал | план (весь список) | `docs/business-logic.md` |
| 4 Архитектурные требования | в работе | `docs/architecture.md` |
| 5 Обоснование решений | в работе | `docs/architecture.md`, `docs/bukza-migration.md` |
| 6 Формат результата | в работе | этот файл, `docs/ai-usage.md`, `docs/time-log.md` |

---

## Структура репозитория

```
app/                    страницы, лейауты и глобальные стили приложения
layers/eve-ui/          дизайн-система (копия из Somatrix)
layers/eve-core/        платформенный слой (копия из Somatrix)
layers/ipanema-core/    доменный слой: аренда залов, бронирования, интеграции
public/                 статика
scripts/                seed, служебные скрипты
server/                 эндпоинты уровня приложения
docs/                   документация (см. «Содержание документации»)
docker/                 Dockerfile, docker-compose, nginx, pm2
```

Репозиторий публичный; секретов и боевых ключей в нём быть не должно.
