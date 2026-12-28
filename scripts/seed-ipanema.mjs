/**
 * Демо-данные Ipanema.
 *
 * Создаёт: развёртывание (`sources`), платформенный конфиг (`configs`) и
 * справочник языков (`languages`), демо-бизнес с адресом `example`, две площадки,
 * 10 залов, тарифную сетку, промокоды, базу клиентов, брони на две недели назад и
 * вперёд (со слотами — именно они физически не дают броням пересекаться),
 * подписку на события, токен API и немного записей журнала интеграций.
 *
 * Запуск: `pnpm seed` (читает `.env.dev`). Скрипт идемпотентен: демо-бизнес
 * удаляется вместе со своими документами и создаётся заново. Контейнер зовёт его
 * сам при первом старте, когда база пуста (см. `docker/entrypoint.sh`).
 */
import { MongoClient, ObjectId } from 'mongodb'
import { createHash, randomBytes } from 'node:crypto'

const URI = process.env.MONGODB_URI
  || `mongodb://${process.env.DB_HOST || '127.0.0.1'}:${process.env.DB_PORT || 27017}`
const DB_NAME = process.env.DB_DATABASE || 'ipanema'

const DEMO_SLUGS = ['example', 'demo', 'ipanema-lab']
const TZ = 'Europe/Moscow'
const TZ_OFFSET = '+03:00'

/** Часовой пояс бизнеса — Москва, поэтому смещение фиксировано. */
const pad = (value) => String(value).padStart(2, '0')
function msk(year, month, day, hour = 0, minute = 0) {
  return `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}:00${TZ_OFFSET}`
}

/** Календарная дата в Москве на момент сдвига. */
function mskDate(shiftDays = 0) {
  const shifted = new Date(Date.now() + 3 * 3600 * 1000 + shiftDays * 86400 * 1000)
  return { year: shifted.getUTCFullYear(), month: shifted.getUTCMonth() + 1, day: shifted.getUTCDate() }
}

function sha256ApiToken(token) {
  return createHash('sha256').update(`${token}:ipanema-api`).digest('hex')
}

/** Уникальные номера брони внутри зала — вместо проверки пересечений. */
const TEMPLATES = [
  { name: 'Репетиция', kind: 'rehearsal' },
  { name: 'Свадебный танец', kind: 'wedding' },
  { name: 'Индивидуальное занятие', kind: 'private' },
  { name: 'Детская группа', kind: 'kids' },
  { name: 'Корпоратив', kind: 'corporate' },
  { name: 'Мастер-класс', kind: 'workshop' },
]

const CLIENT_NAMES = [
  'Анна Соколова', 'Игорь Петров', 'Мария Левина', 'Дмитрий Орлов', 'Ольга Ким',
  'Сергей Гущин', 'Екатерина Власова', 'Павел Демин', 'Юлия Родина', 'Артём Белов',
  'Наталья Гордеева', 'Роман Шилов', 'Вера Астахова', 'Максим Кузьмин',
]

const HALLS = [
  { name: 'Большой зал', areaM2: 120 },
  { name: 'Бальный', areaM2: 110 },
  { name: 'Стандарт', areaM2: 95 },
  { name: 'Латинский', areaM2: 85 },
  { name: 'Самба', areaM2: 80 },
  { name: 'Зеркальный', areaM2: 70 },
  { name: 'Танго', areaM2: 65 },
  { name: 'Стеклянный', areaM2: 55 },
  { name: 'Камерный', areaM2: 45 },
  { name: 'Малый зал', areaM2: 35 },
]

const COLORS = ['#ff783c', '#e0562f', '#c2410c', '#ff9d6e', '#8b5cf6', '#0ea5e9', '#10b981', '#f59e0b']

/** Тарифные правила: сначала общие, затем правила конкретных залов. */
function buildTariffs(businessId, halls) {
  const common = [
    { name: 'Дневной', priority: 0, daysOfWeek: [1, 2, 3, 4, 5], timeFrom: '09:00', timeTo: '18:00', pricePerHour: 1500 },
    { name: 'Вечерний', priority: 1, daysOfWeek: [1, 2, 3, 4, 5], timeFrom: '18:00', timeTo: '23:00', pricePerHour: 2200 },
    { name: 'Выходной', priority: 2, daysOfWeek: [0, 6], timeFrom: '09:00', timeTo: '23:00', pricePerHour: 2500 },
  ].map((rule) => ({ ...rule, businessId, hallId: null, minDurationMinutes: 60, validFrom: null, validTo: null }))

  const premium = halls.slice(0, 3).map((hall) => ({
    businessId,
    hallId: String(hall._id),
    name: `Премиум · ${hall.name}`,
    priority: 10,
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    timeFrom: '09:00',
    timeTo: '23:00',
    pricePerHour: 3000,
    minDurationMinutes: 60,
    validFrom: null,
    validTo: null,
  }))

  return [...common, ...premium]
}

function tariffFor(rules, hallId, weekday, hour) {
  const matching = rules.filter((rule) =>
    (rule.hallId === null || rule.hallId === String(hallId))
    && rule.daysOfWeek.includes(weekday)
    && hour >= Number(rule.timeFrom.slice(0, 2))
    && hour < Number(rule.timeTo.slice(0, 2)))
  if (!matching.length) return null
  // Приоритет выше — правило точнее (зал важнее общего, выходной важнее буднего).
  return matching.sort((a, b) => b.priority - a.priority)[0]
}

/**
 * Цена брони по получасовым отрезкам: соседние отрезки с одним тарифом
 * склеиваются в один `breakdown`-сегмент. Повторяет логику расчёта в приложении
 * настолько, чтобы чеки и аналитика выглядели правдоподобно.
 */

async function main() {
  const client = new MongoClient(URI)
  await client.connect()
  const db = client.db(DB_NAME)

  // --- развёртывание и платформенный конфиг ---
  await db.collection('sources').updateOne(
    { id: 'IPN' },
    {
      $set: {
        id: 'IPN',
        appId: 'IPN',
        title: 'ipanema.app',
        color: 'rgb(255, 120, 60)',
        site: {
          title: 'Ipanema',
          description: 'Онлайн-аренда залов: расписание, тарифы и брони в одном окне',
          url: 'http://localhost:3021/',
          devPort: 3021,
          baseUrl: '/',
        },
        config: { dev: { baseUrl: '/' }, prod: { baseUrl: '/' } },
        updated_at: new Date().toISOString(),
      },
      $setOnInsert: { created_at: new Date().toISOString() },
    },
    { upsert: true },
  )

  await db.collection('configs').updateOne(
    { Source: 'IPN' },
    {
      $set: {
        Source: 'IPN',
        site: {
          title: 'Ipanema',
          description: 'Онлайн-аренда залов: расписание, тарифы и брони в одном окне',
          url: 'http://localhost:3021/',
          devPort: 3021,
          prependTitle: false,
        },
        business: { name: 'Ipanema', email: 'hello@ipanema.app', phone: '+7 000 000-00-00', address: 'Москва' },
        mainColor: '#ff783c',
        emailing: { cc: '', bcc: '' },
      },
    },
    { upsert: true },
  )

  // Интерфейс Ipanema только на русском, поэтому и в справочнике языков одна
  // запись: `useUser().language` берёт её как язык по умолчанию.
  await db.collection('languages').updateOne(
    { id: 'ru' },
    { $set: { id: 'ru', title: 'Русский', icon: 'flag:ru-4x3' } },
    { upsert: true },
  )

  // --- чистим прошлый демо-прогон ---
  const stale = await db.collection('businesses')
    .find({ slug: { $in: DEMO_SLUGS } }, { projection: { _id: 1 } })
    .toArray()
  const staleIds = stale.map((item) => String(item._id))
  if (staleIds.length) {
    for (const collection of [
      'locations', 'halls', 'tariffs', 'bookings', 'bookingSlots', 'bookingSeries',
      'businessClients', 'promocodes', 'apiTokens', 'webhookSubscriptions',
      'outboundEvents', 'inboundEvents', 'eventLog', 'mockSystems', 'mockDeliveries',
      'contentPages', 'contentSections',
    ]) {
      await db.collection(collection).deleteMany({ businessId: { $in: staleIds } })
    }
    await db.collection('businesses').deleteMany({ _id: { $in: stale.map((item) => item._id) } })
  }

  const DEMO_PHONES = ['+79990000001', '+79990000002', '+79990000009']
  await db.collection('accounts').deleteMany({ phone: { $in: DEMO_PHONES } })

  const now = new Date().toISOString()

  // --- аккаунты: владелец, сотрудник и клиент ---
  const ownerId = String((await db.collection('accounts').insertOne({
    phone: '+79990000001',
    firstName: 'Ольга',
    lastName: 'Владелец',
    role: 'admin',
    language: 'ru',
    createdAt: now,
  })).insertedId)

  const staffId = String((await db.collection('accounts').insertOne({
    phone: '+79990000002',
    firstName: 'Иван',
    lastName: 'Администратор',
    role: 'manager',
    language: 'ru',
    createdAt: now,
  })).insertedId)

  const clientAccountId = String((await db.collection('accounts').insertOne({
    phone: '+79990000009',
    firstName: 'Анна',
    lastName: 'Соколова',
    role: 'user',
    language: 'ru',
    createdAt: now,
  })).insertedId)

  // --- бизнес (тенант) ---
  const business = {
    slug: 'example',
    name: 'Example dance studio',
    status: 'active',
    ownerAccountId: ownerId,
    staffAccountIds: [staffId],
    timezone: TZ,
    currency: 'RUB',
    contacts: { phone: '+7 495 000-00-01', email: 'demo@ipanema.app', address: 'Москва, ул. Танцевальная, 1' },
    bookingSettings: {
      minDurationMinutes: 60,
      maxDurationMinutes: 480,
      slotStepMinutes: 30,
      bufferMinutes: 0,
      autoConfirm: true,
      cancelBeforeHours: 24,
    },
    defaultPricePerHour: 1500,
    onboarding: { steps: ['business', 'location', 'hall', 'tariff'], completedAt: now },
    createdAt: now,
    updatedAt: now,
  }
  const businessId = String((await db.collection('businesses').insertOne(business)).insertedId)

  // --- площадки ---
  const locationDocs = [
    { businessId, name: 'Основная площадка', address: 'Москва, ул. Танцевальная, 1', timezone: TZ, createdAt: now },
    { businessId, name: 'Филиал на Арбате', address: 'Москва, ул. Арбат, 24', timezone: TZ, createdAt: now },
  ]
  const locationIds = (await db.collection('locations').insertMany(locationDocs)).insertedIds

  // --- 10 залов: площадь задаёт вместимость (~3 м² на человека) ---
  const capacityFor = (areaM2) => Math.round(areaM2 / 3)
  const hallDocs = HALLS.map((hall, index) => ({
    businessId,
    locationId: String(locationIds[index % 2]),
    name: hall.name,
    capacity: capacityFor(hall.areaM2),
    areaM2: hall.areaM2,
    description: `${hall.name}: ${TEMPLATES[index % TEMPLATES.length].name.toLowerCase()}, зеркальная стена, звук.`,
    color: COLORS[index % COLORS.length],
    status: 'active',
    workingHours: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
      weekday,
      from: index % 5 === 4 ? '10:00' : '09:00',
      to: '23:00',
    })),
    slotStepMinutes: index % 3 === 0 ? 60 : 30,
    onlineBooking: index % 7 !== 6,
    createdAt: now,
    updatedAt: now,
  }))
  const hallIds = (await db.collection('halls').insertMany(hallDocs)).insertedIds
  const halls = hallDocs.map((hall, index) => ({ ...hall, _id: hallIds[index] }))

  // --- тарифы ---
  const tariffDocs = buildTariffs(businessId, halls)
  const tariffIds = (await db.collection('tariffs').insertMany(tariffDocs)).insertedIds
  tariffDocs.forEach((tariff, index) => { tariff.tariffId = String(tariffIds[index]) })

  // --- промокоды ---
  await db.collection('promocodes').insertMany([
    {
      businessId, code: 'DANCE10', kind: 'percent', value: 10, hallIds: [], minDurationMinutes: null,
      maxDiscount: null, validFrom: null, validUntil: null, maxUses: 100, usedCount: 0,
      status: 'active', createdAt: now, updatedAt: now,
    },
    {
      businessId, code: 'FIRST500', kind: 'fixed', value: 500, hallIds: [], minDurationMinutes: 120,
      maxDiscount: null, validFrom: null, validUntil: null, maxUses: 50, usedCount: 0,
      status: 'active', createdAt: now, updatedAt: now,
    },
    {
      businessId, code: 'WEEKEND15', kind: 'percent', value: 15, hallIds: [String(hallIds[0]), String(hallIds[1])],
      minDurationMinutes: null, maxDiscount: 1500, validFrom: null, validUntil: null, maxUses: null,
      usedCount: 0, status: 'active', createdAt: now, updatedAt: now,
    },
  ])

  // --- контент публичной страницы: «Simple ipanema editor» (ТЗ 3.6.1) ---
  // Главная страница `home` и блоки, которые владелец редактирует в кабинете
  // (`/dashboard/pages`). Порядок задаёт `weight`; `hero` и `contacts` наполняют
  // шапку страницы брони, остальные идут под формой.
  const homePageId = String((await db.collection('contentPages').insertOne({
    businessId,
    slug: 'home',
    title: 'Главная',
    enabled: true,
    weight: 0,
    createdAt: now,
    updatedAt: now,
  })).insertedId)

  await db.collection('contentSections').insertMany([
    {
      businessId,
      pageId: homePageId,
      type: 'hero',
      enabled: true,
      weight: 0,
      content: {
        title: 'Example dance studio',
        subtitle: 'Танцевальные залы в центре Москвы: выбирайте зал, дату и время — стоимость посчитается сама.',
      },
      createdAt: now,
      updatedAt: now,
    },
    {
      businessId,
      pageId: homePageId,
      type: 'about',
      enabled: true,
      weight: 1,
      content: {
        title: 'О студии',
        text: 'Десять залов с зеркальными стенами, профессиональным звуком и танцевальным покрытием. '
          + 'Мы работаем каждый день с 09:00 до 23:00, а онлайн-бронирование открыто круглосуточно.',
      },
      createdAt: now,
      updatedAt: now,
    },
    {
      businessId,
      pageId: homePageId,
      type: 'gallery',
      enabled: true,
      weight: 2,
      content: { title: 'Наши залы', images: ['/hero-dance-hall.jpg'] },
      createdAt: now,
      updatedAt: now,
    },
    {
      businessId,
      pageId: homePageId,
      type: 'faq',
      enabled: true,
      weight: 3,
      content: {
        title: 'Частые вопросы',
        items: [
          { question: 'Как забронировать зал?', answer: 'Выберите зал, дату и время на этой странице, укажите имя и телефон — бронь подтвердится сразу.' },
          { question: 'Можно ли отменить бронь?', answer: 'Да. Отменить бронь можно в личном кабинете не позднее чем за 24 часа до начала.' },
          { question: 'Есть ли промокоды?', answer: 'Да, поле промокода есть в форме брони. Например, DANCE10 даёт скидку 10%.' },
        ],
      },
      createdAt: now,
      updatedAt: now,
    },
    {
      businessId,
      pageId: homePageId,
      type: 'contacts',
      enabled: true,
      weight: 4,
      content: {
        title: 'Контакты',
        phone: '+7 495 000-00-01',
        email: 'demo@ipanema.app',
        address: 'Москва, ул. Танцевальная, 1',
        hours: 'Ежедневно 09:00–23:00',
      },
      createdAt: now,
      updatedAt: now,
    },
  ])

  // Вторая страница — «О нас»: показывает, что страниц может быть несколько,
  // а у каждой свой набор блоков. Порядок страниц задаёт `weight`.
  const aboutPageId = String((await db.collection('contentPages').insertOne({
    businessId,
    slug: 'about',
    title: 'О нас',
    enabled: true,
    weight: 1,
    createdAt: now,
    updatedAt: now,
  })).insertedId)

  await db.collection('contentSections').insertMany([
    {
      businessId,
      pageId: aboutPageId,
      type: 'about',
      enabled: true,
      weight: 0,
      content: {
        title: 'Кто мы',
        text: 'Example dance studio — это десять залов для танцев, репетиций и съёмок. '
          + 'Мы открылись в 2015 году и с тех пор помогаем школам, студиям и командам '
          + 'находить площадку под свои задачи: от утренних репетиций до вечерних классов.',
      },
      createdAt: now,
      updatedAt: now,
    },
    {
      businessId,
      pageId: aboutPageId,
      type: 'gallery',
      enabled: true,
      weight: 1,
      content: { title: 'Как это выглядит', images: ['/hero-dance-hall.jpg'] },
      createdAt: now,
      updatedAt: now,
    },
    {
      businessId,
      pageId: aboutPageId,
      type: 'faq',
      enabled: true,
      weight: 2,
      content: {
        title: 'Организационные вопросы',
        items: [
          { question: 'Можно ли приехать на экскурсию?', answer: 'Да, напишите нам — покажем залы и расскажем, что входит в стоимость.' },
          { question: 'Есть ли парковка?', answer: 'Рядом с основной площадкой есть бесплатная парковка для клиентов.' },
        ],
      },
      createdAt: now,
      updatedAt: now,
    },
  ])

  // --- клиенты ---
  const clientDocs = CLIENT_NAMES.map((name, index) => {
    const doc = {
      businessId,
      name,
      phone: `+7999500${String(index).padStart(4, '0')}`,
      note: index % 4 === 0 ? 'Постоянный клиент, любит вечерние слоты' : '',
      tags: [index % 3 === 0 ? 'постоянный' : 'новый', index % 2 === 0 ? 'свадьба' : 'репетиция'],
      visitsCount: 0,
      lastVisitAt: null,
      createdAt: now,
    }
    // `accountId` только у клиента с аккаунтом: иначе ломается уникальный индекс.
    if (index === 0) doc.accountId = clientAccountId
    return doc
  })
  const clientIds = (await db.collection('businessClients').insertMany(clientDocs)).insertedIds
  const clients = clientDocs.map((doc, index) => ({ ...doc, _id: String(clientIds[index]) }))

  // --- брони: две недели назад и две вперёд ---
  const bookings = []
  const slots = []
  const occupied = new Map() // hallId -> Set(slotStart)
  const visits = new Map() // clientId -> { count, last }

  const promos = {
    DANCE10: { code: 'DANCE10', kind: 'percent', value: 10, maxDiscount: null },
    FIRST500: { code: 'FIRST500', kind: 'fixed', value: 500, maxDiscount: null },
  }

  for (let dayShift = -14; dayShift <= 14; dayShift++) {
    const date = mskDate(dayShift)
    const weekday = new Date(Date.UTC(date.year, date.month - 1, date.day)).getUTCDay()
    const isWeekend = weekday === 0 || weekday === 6

    for (let hallIndex = 0; hallIndex < halls.length; hallIndex++) {
      const hall = halls[hallIndex]
      const hallId = String(hall._id)
      // Выходные загружены плотнее, будни — реже: так аналитика выглядит живой.
      const perDay = isWeekend ? 2 + (hallIndex % 3) : 1 + (hallIndex % 2)
      const step = hall.slotStepMinutes

      for (let n = 0; n < perDay; n++) {
        const startHour = 9 + ((hallIndex * 3 + dayShift + n * 5) % 12)
        const durationMinutes = [60, 90, 120, 180][(hallIndex + n) % 4]
        if (startHour + durationMinutes / 60 > 23) continue
        // Слоты кратны шагу сетки зала, иначе они «вылезут» за пределы брони.
        if (durationMinutes % step !== 0) continue

        // Слоты должны попадать в сетку зала.
        const slotStarts = []
        for (let offset = 0; offset < durationMinutes; offset += step) {
          slotStarts.push(`${date.year}-${pad(date.month)}-${pad(date.day)} ${pad(startHour + Math.floor(offset / 60))}:${pad(offset % 60)}`)
        }
        const taken = occupied.get(hallId) || new Set()
        if (slotStarts.some((slot) => taken.has(slot))) continue

        const start = msk(date.year, date.month, date.day, startHour)
        const endMinutes = startHour * 60 + durationMinutes
        const end = msk(date.year, date.month, date.day, Math.floor(endMinutes / 60), endMinutes % 60)

        const client = clients[(hallIndex * 2 + n + dayShift + 100) % clients.length]
        const template = TEMPLATES[(hallIndex + n) % TEMPLATES.length]
        const promoKey = (hallIndex + n) % 7 === 0 ? (durationMinutes >= 120 ? 'FIRST500' : 'DANCE10') : null
        const promoRule = promoKey ? promos[promoKey] : null

        const baseRules = tariffDocs.map((rule) => ({ ...rule, weekday }))
        const matched = tariffFor(baseRules, hallId, weekday, startHour)
        if (!matched) continue

        const segments = []
        let base = 0
        for (let offset = 0; offset < durationMinutes; offset += 30) {
          const hour = startHour + Math.floor(offset / 60)
          const rule = tariffFor(baseRules, hallId, weekday, hour) || matched
          const amount = Math.round((rule.pricePerHour * 30) / 60)
          const last = segments[segments.length - 1]
          if (last && last.label === rule.name) {
            last.minutes += 30
            last.amount += amount
          } else {
            segments.push({
              tariffId: rule.tariffId || null,
              label: rule.name,
              from: `${pad(hour)}:${pad(offset % 60)}`,
              to: '',
              minutes: 30,
              amount,
            })
          }
          base += amount
        }

        let discount = 0
        if (promoRule) {
          discount = promoRule.kind === 'percent'
            ? Math.round((base * promoRule.value) / 100)
            : Math.min(promoRule.value, base)
          if (promoRule.maxDiscount) discount = Math.min(discount, promoRule.maxDiscount)
        }

        const past = dayShift < 0
        const todayShift = dayShift === 0
        let status = 'confirmed'
        if (past) status = (hallIndex + n) % 9 === 0 ? 'no_show' : 'completed'
        else if (todayShift && n === 0) status = 'new'

        // Одна отменённая бронь на весь период — для проверки фильтров и отмены.
        if (dayShift === 2 && hallIndex === 0 && n === 0) status = 'cancelled'

        const paymentStatus = status === 'completed'
          ? ((hallIndex + n) % 5 === 0 ? 'partial' : 'paid')
          : ((hallIndex + n) % 3 === 0 ? 'paid' : 'unpaid')
        const total = Math.max(0, base - discount)
        const paidAmount = paymentStatus === 'paid' ? total : paymentStatus === 'partial' ? Math.round(total / 2) : 0

        const createdAt = msk(date.year, date.month, date.day, Math.max(7, startHour - 48 > 0 ? startHour - 48 : 7))
        const booking = {
          _id: new ObjectId(),
          businessId,
          hallId,
          locationId: String(hall.locationId),
          startsAt: start,
          endsAt: end,
          durationMinutes,
          clientId: status === 'cancelled' ? null : String(client._id),
          clientName: client.name,
          clientPhone: client.phone,
          status,
          source: (hallIndex + n) % 5 === 0 ? 'client' : (hallIndex + n) % 7 === 0 ? 'api' : 'admin',
          price: { total, currency: 'RUB', breakdown: segments },
          paymentStatus,
          paidAmount,
          promo: promoRule ? { code: promoRule.code, discount } : null,
          seriesId: null,
          comment: template.name,
          createdBy: (hallIndex + n) % 2 === 0 ? ownerId : staffId,
          history: [{ at: createdAt, by: ownerId, action: 'created', payload: { source: 'seed' } }],
          createdAt,
          updatedAt: createdAt,
        }
        bookings.push(booking)

        if (status !== 'cancelled') {
          for (const slotStart of slotStarts) {
            taken.add(slotStart)
            const [slotDate, slotTime] = slotStart.split(' ')
            const [slotHour, slotMinute] = slotTime.split(':').map(Number)
            const slotEndMinutes = slotHour * 60 + slotMinute + step
            const [year, month, day] = slotDate.split('-').map(Number)
            slots.push({
              businessId,
              hallId,
              bookingId: String(booking._id),
              slotStart: msk(year, month, day, slotHour, slotMinute),
              slotEnd: msk(year, month, day, Math.floor(slotEndMinutes / 60), slotEndMinutes % 60),
              createdAt,
            })
          }
          occupied.set(hallId, taken)

          const stat = visits.get(String(client._id)) || { count: 0, last: null }
          stat.count += 1
          if (!stat.last || booking.startsAt > stat.last) stat.last = booking.startsAt
          visits.set(String(client._id), stat)
        }
      }
    }
  }

  await db.collection('bookings').insertMany(bookings)
  await db.collection('bookingSlots').insertMany(slots)

  for (const [clientId, stat] of visits) {
    await db.collection('businessClients').updateOne(
      { _id: new ObjectId(clientId) },
      { $set: { visitsCount: stat.count, lastVisitAt: stat.last } },
    )
  }

  // --- подписка на события и токен API ---
  // События доставляются на страницу-имитацию amoCRM внутри этого же приложения
  // (`/dashboard/amo-emu`): она принимает вебхуки, проверяет подпись и показывает журнал.
  const webhookSecret = `whsec_${randomBytes(16).toString('hex')}`
  const amoReceiveUrl = process.env.AMO_RECEIVE_URL || 'http://localhost:3021/api/amo/webhook'
  const subscriptionId = String((await db.collection('webhookSubscriptions').insertOne({
    businessId,
    url: amoReceiveUrl,
    events: ['booking.created', 'booking.updated', 'booking.cancelled', 'booking.payment_changed'],
    secret: webhookSecret,
    status: 'active',
    lastDeliveryAt: null,
    lastStatusCode: null,
    lastError: '',
    createdAt: now,
    updatedAt: now,
  })).insertedId)

  const apiToken = `ipn_${randomBytes(24).toString('hex')}`
  await db.collection('apiTokens').insertOne({
    businessId,
    name: 'Имитация amoCRM',
    tokenHash: sha256ApiToken(apiToken),
    prefix: apiToken.slice(0, 12),
    status: 'active',
    createdAt: now,
    createdBy: ownerId,
  })

  // Настройки имитации внешней системы: страница `/dashboard/amo-emu` берёт
  // отсюда адрес, токен и секрет. В реальной amoCRM эти значения лежали бы на её
  // стороне.
  await db.collection('mockSystems').insertOne({
    businessId,
    kind: 'amocrm',
    name: 'amoCRM (имитация)',
    baseUrl: process.env.AMO_BASE_URL || 'http://localhost:3021',
    receiveUrl: amoReceiveUrl,
    token: apiToken,
    secret: webhookSecret,
    subscriptionId,
    createdAt: now,
  })

  // --- журнал интеграций: доставленное, повторное и принятое событие ---
  const sample = bookings.find((booking) => booking.status === 'confirmed') || bookings[0]
  const eventKey = `evt_${String(sample._id)}_booking.created_${subscriptionId}`
  await db.collection('outboundEvents').insertMany([
    {
      businessId,
      bookingId: String(sample._id),
      subscriptionId,
      type: 'booking.created',
      payload: {
        id: eventKey,
        type: 'booking.created',
        at: now,
        business: { id: businessId, slug: 'example', name: business.name, timezone: TZ },
        booking: {
          id: String(sample._id),
          hallId: sample.hallId,
          startsAt: sample.startsAt,
          endsAt: sample.endsAt,
          status: sample.status,
          price: sample.price,
          client: { id: sample.clientId, name: sample.clientName, phone: sample.clientPhone },
        },
      },
      idempotencyKey: eventKey,
      status: 'delivered',
      attempts: 1,
      lastError: '',
      lastStatusCode: 200,
      nextAttemptAt: null,
      createdAt: now,
      deliveredAt: now,
    },
    {
      businessId,
      bookingId: String(sample._id),
      subscriptionId,
      type: 'booking.payment_changed',
      payload: { id: `evt_seed_retry`, type: 'booking.payment_changed', at: now, booking: { id: String(sample._id) } },
      idempotencyKey: 'evt_seed_retry',
      status: 'failed',
      attempts: 2,
      lastError: 'timeout',
      lastStatusCode: null,
      nextAttemptAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
      createdAt: now,
    },
  ])

  await db.collection('inboundEvents').insertOne({
    businessId,
    source: 'api',
    externalId: 'amo-1001',
    type: 'booking.cancelled',
    payload: { bookingId: String(sample._id) },
    status: 'processed',
    result: { bookingId: String(sample._id), applied: 'cancelled' },
    receivedAt: now,
    processedAt: now,
  })

  // Одно уже принятое вебхук-событие — чтобы журнал имитации не был пустым.
  await db.collection('mockDeliveries').insertOne({
    businessId,
    eventId: eventKey,
    type: 'booking.created',
    bookingId: String(sample._id),
    valid: true,
    receivedAt: now,
    body: JSON.stringify({
      id: eventKey,
      type: 'booking.created',
      at: now,
      business: { id: businessId, slug: 'example', name: business.name, timezone: TZ },
      booking: { id: String(sample._id), startsAt: sample.startsAt, endsAt: sample.endsAt, status: sample.status },
    }),
  })

  await db.collection('eventLog').insertMany([
    { businessId, direction: 'out', type: 'booking.created', status: 'delivered', bookingId: String(sample._id), message: 'HTTP 200', at: now },
    { businessId, direction: 'out', type: 'booking.payment_changed', status: 'failed', bookingId: String(sample._id), message: 'timeout', at: now },
    { businessId, direction: 'in', type: 'booking.cancelled', status: 'processed', bookingId: String(sample._id), message: 'amo-1001', at: now },
  ])

  await client.close()

  const cancelled = bookings.filter((booking) => booking.status === 'cancelled').length
  console.log('')
  console.log('Демо-данные Ipanema готовы:')
  console.log('  бизнес         ' + business.name + ` (slug: example, id: ${businessId})`)
  console.log(`  площадки       2, залов ${halls.length}, тарифов ${tariffDocs.length}, промокодов 3`)
  console.log(`  клиенты        ${clients.length}`)
  console.log(`  брони          ${bookings.length} (отменено ${cancelled}), слотов ${slots.length}`)
  console.log('  контент        страницы home и about, 8 блоков (обложка, о нас, галерея, FAQ, контакты)')
  console.log('')
  console.log('Вход по телефону (код всегда 0000):')
  console.log('  владелец       +79990000001')
  console.log('  сотрудник      +79990000002')
  console.log('  клиент         +79990000009')
  console.log('')
  console.log('Витрина:   http://example.localhost:3021/  или  /api/public/business?business=example')
  console.log('Имитация amoCRM: http://example.localhost:3021/dashboard/amo-emu')
  console.log(`Токен API: ${apiToken}`)
  console.log(`Секрет вебхука: ${webhookSecret}`)
  console.log('')
}

main().catch((error) => {
  console.error('Не удалось создать демо-данные:', error)
  process.exit(1)
})
