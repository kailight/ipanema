<script setup lang="ts">
import type { AvailabilityWindow, HallAvailability } from '#types'
import dayjs from 'dayjs'

/**
 * Публичная страница онлайн-брони бизнеса (ТЗ 3.4).
 *
 * Один компонент обслуживает и поддомен (`example.localhost/`), и запасной
 * адрес на основном домене (`/b/example`): адрес бизнеса приходит пропом
 * `slug`, а если он пуст — берётся из поддомена через `useTenant`.
 *
 * Поток: дата и длительность → свободные окна по залам → выбор окна → имя и
 * телефон → бронь. Занятость подтверждает сервер (уникальный индекс слотов),
 * поэтому две одновременные попытки на одно время не создадут две брони.
 */
const props = withDefaults(defineProps<{ slug?: string }>(), { slug: '' })

const { get, post } = useApi()
const { error: toastError, success } = useToaster()
const { slug: tenantSlug } = useTenant()

const slug = computed(() => props.slug || tenantSlug.value || '')

const scrollTarget = ref<string | null>(null)

// --- Данные бизнеса ----------------------------------------------------------
const businessQuery = computed(() => (props.slug ? { business: props.slug } : {}))

const { data: card, pending: loadingCard, error: cardError } = await useAsyncData(
  () => `ipn-public-business:${slug.value}`,
  () => get<any>('public/business', businessQuery.value),
  { watch: [slug] },
)

const business = computed(() => card.value?.business || null)
const halls = computed<any[]>(() => card.value?.halls || [])
const currency = computed(() => business.value?.currency || 'RUB')
const tz = computed(() => business.value?.timezone || 'Europe/Moscow')

// --- Контент страницы (ТЗ 3.6.1) --------------------------------------------
// Блоки, собранные в кабинете («Simple ipanema editor»): обложка и контакты
// дополняют шапку, остальные («О нас», галерея, FAQ) идут под формой брони.
const { data: content } = await useAsyncData(
  () => `ipn-public-content:${slug.value}`,
  () => get<{ page: any, sections: any[] }>('public/content', businessQuery.value)
    .catch(() => ({ page: null, sections: [] })),
  { watch: [slug], default: () => ({ page: null, sections: [] }) },
)

const sections = computed<any[]>(() => content.value?.sections || [])
const heroContent = computed<any>(() => sections.value.find(s => s.type === 'hero')?.content || null)
const contactsContent = computed<any>(() => sections.value.find(s => s.type === 'contacts')?.content || null)
const pageBlocks = computed<any[]>(() => sections.value.filter(s => !['hero', 'contacts'].includes(s.type)))

/** Телефон/почта/адрес: из блока «Контакты», с откатом на карточку бизнеса. */
const contactInfo = computed(() => {
  const site = business.value?.contacts || {}
  const block = contactsContent.value || {}
  return {
    phone: block.phone || site.phone || '',
    email: block.email || site.email || '',
    address: block.address || site.address || '',
    hours: block.hours || '',
  }
})

/** Обложка: фон из блока «Обложка», если задан. */
const heroStyle = computed<Record<string, string>>(() =>
  heroContent.value?.imageUrl ? { backgroundImage: `url(${heroContent.value.imageUrl})` } : {})

const heroTitle = computed(() => heroContent.value?.title || business.value?.name || 'Загрузка…')
const heroSubtitle = computed(() =>
  heroContent.value?.subtitle || 'Выберите зал, дату и время — стоимость посчитается автоматически.')

// --- Запрос доступности ------------------------------------------------------
const today = () => dayjs().tz(tz.value).format('YYYY-MM-DD')

const date = ref('')
const durationMinutes = ref<number | ''>('')

const durationOptions = computed(() => {
  const settings = business.value?.bookingSettings || {}
  const min = Number(settings.minDurationMinutes || 30)
  const max = Number(settings.maxDurationMinutes || 240)
  const steps = [30, 60, 90, 120, 180, 240, 360, 480]
  return steps
    .filter(v => v >= min && v <= max)
    .map(v => ({ title: durationLabel(v), value: v }))
})

// Дата и длительность по умолчанию — из настроек бизнеса, когда его загрузили.
watch(business, (value) => {
  if (!value) return
  if (!date.value) date.value = today()
  if (durationMinutes.value === '') {
    const settings = value.bookingSettings || {}
    durationMinutes.value = Number(settings.defaultDurationMinutes || settings.minDurationMinutes || 60)
  }
}, { immediate: true })

const availabilityKey = computed(() => `ipn-public-availability:${slug.value}:${date.value}:${durationMinutes.value}`)

const { data: availability, pending: loadingAvailability } = await useAsyncData(
  availabilityKey,
  async () => {
    if (!date.value) return null
    return get<{ date: string, halls: HallAvailability[] }>('public/availability', {
      ...businessQuery.value,
      date: date.value,
      ...(durationMinutes.value ? { durationMinutes: durationMinutes.value } : {}),
    })
  },
  { watch: [date, durationMinutes, slug] },
)

const hallsAvailability = computed<HallAvailability[]>(() => availability.value?.halls || [])

// --- Схема здания ------------------------------------------------------------
// Чертеж этажа: два коридора крест-накрест делят план на четверти, а залы — это
// комнаты по сторонам коридоров. Дверь каждого зала выходит в коридор, снизу —
// вход со стрелкой в вертикальный коридор. Ширина комнаты пропорциональна
// метражу зала, цвет комнаты — цвету зала.
const schemaOpen = ref(true)
const highlightHall = ref('')

/** Прямоугольник плана и служебные размеры чертежа. */
const PLAN = { w: 780, h: 470, pad: 7, wall: 5, corridor: 44, entrance: 64 }
const PLAN_GRID_ID = 'ipn-plan-grid'

/** Контрастный цвет подписи на заливке зала. */
function inkOn(hex: string): string {
  const value = String(hex || '').replace('#', '')
  const full = value.length === 3 ? value.split('').map(c => c + c).join('') : value
  if (!/^[0-9a-f]{6}$/i.test(full)) return '#ffffff'
  const [r, g, b] = [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16) / 255)
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return lum > 0.62 ? '#141414' : '#ffffff'
}

function roomMeta(hall: any): string {
  const parts: string[] = []
  if (hall.areaM2) parts.push(`${hall.areaM2} м²`)
  if (hall.capacity) parts.push(`~${hall.capacity} чел.`)
  if (!hall.onlineBooking) parts.push('офлайн')
  return parts.join(' · ')
}

/** Обрезка подписи по ширине комнаты. */
function fitLabel(text: string, maxWidth: number, fontSize: number): string {
  const max = Math.max(3, Math.floor(maxWidth / (fontSize * 0.62)))
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

/**
 * Раскладка залов одного ряда: комнаты стоят вплотную друг к другу и делят
 * ширину ряда пропорционально метражу. Каждая комната касается коридора
 * длинной стороной, поэтому у всех есть дверь.
 */
function layoutRow(nodes: any[], rect: { x: number, y: number, w: number, h: number }) {
  const total = nodes.reduce((sum, node) => sum + node.weight, 0)
  if (!total || rect.w <= 0 || rect.h <= 0) return []
  let x = rect.x
  return nodes.map((node) => {
    const w = (rect.w * node.weight) / total
    const room = { ...node, x, y: rect.y, w, h: rect.h }
    x += w
    return room
  })
}

/**
 * Раскладка залов по четырём четвертям плана. Сначала залы раскидываются по
 * четвертям жадным способом, затем перестановками суммы метража выравниваются —
 * чем ровнее суммы, тем точнее площадь комнаты на плане повторяет метраж зала.
 */
function partition4(nodes: any[]) {
  const buckets: any[][] = [[], [], [], []]
  const sums = [0, 0, 0, 0]

  for (const node of [...nodes].sort((a, b) => b.weight - a.weight)) {
    let target = 0
    for (let i = 1; i < buckets.length; i += 1) if (sums[i] < sums[target]) target = i
    buckets[target].push(node)
    sums[target] += node.weight
  }

  const spread = (values: number[]) => Math.max(...values) - Math.min(...values)
  let best = spread(sums)

  for (let pass = 0; pass < 40; pass += 1) {
    let improved = false
    for (let a = 0; a < buckets.length; a += 1) {
      for (let b = a + 1; b < buckets.length; b += 1) {
        for (let i = 0; i < buckets[a].length; i += 1) {
          for (let j = 0; j < buckets[b].length; j += 1) {
            const left = buckets[a][i].weight
            const right = buckets[b][j].weight
            if (left === right) continue
            const next = sums.slice()
            next[a] += right - left
            next[b] += left - right
            const value = spread(next)
            if (value < best - 0.5) {
              best = value
              sums[a] = next[a]
              sums[b] = next[b]
              const swap = buckets[a][i]
              buckets[a][i] = buckets[b][j]
              buckets[b][j] = swap
              improved = true
            }
          }
        }
      }
    }
    if (!improved) break
  }

  return { buckets, sums }
}

const schemaFloor = computed(() => {
  const nodes = halls.value.map((hall) => {
    const area = Number(hall.areaM2) || 0
    return {
      id: hall.id,
      name: hall.name,
      color: hall.color || 'var(--color-accent)',
      meta: roomMeta(hall),
      online: Boolean(hall.onlineBooking),
      weight: area > 0 ? area : 60,
    }
  })

  const inner = {
    x: PLAN.pad,
    y: PLAN.pad,
    w: PLAN.w - PLAN.pad * 2,
    h: PLAN.h - PLAN.pad * 2,
  }
  const thickness = PLAN.corridor
  const centerX = inner.x + inner.w / 2

  // Раскладываем залы по четвертям, выравнивая суммы метража: тогда доля
  // площади комнаты на плане совпадает с долей метража зала — большие залы
  // выходят заметно больше маленьких.
  const { buckets } = partition4(nodes)
  const sums = buckets.map(band => band.reduce((sum, node) => sum + node.weight, 0))
  const topSum = sums[0] + sums[1]
  const bottomSum = sums[2] + sums[3]

  // Высота верхнего и нижнего рядов задаётся их суммарным метражом.
  const bandWidth = inner.w - thickness
  const total = topSum + bottomSum || 1
  const topHeight = (inner.h - thickness) * (topSum / total)
  const bottomHeight = inner.h - thickness - topHeight
  const corridorY = inner.y + topHeight
  const corridorBottom = corridorY + thickness

  // Два коридора крест-накрест: горизонтальный (ось X) и вертикальный (ось Z).
  const corridors = [
    { x: inner.x, y: corridorY, w: inner.w, h: thickness },
    { x: centerX - thickness / 2, y: inner.y, w: thickness, h: inner.h },
  ]

  // Четверти плана по сторонам коридоров; дверь зала смотрит в коридор.
  const quadrants = [
    { x: inner.x, y: inner.y, w: bandWidth / 2, h: topHeight, side: 'bottom' },
    { x: centerX + thickness / 2, y: inner.y, w: bandWidth / 2, h: topHeight, side: 'bottom' },
    { x: inner.x, y: corridorBottom, w: bandWidth / 2, h: bottomHeight, side: 'top' },
    { x: centerX + thickness / 2, y: corridorBottom, w: bandWidth / 2, h: bottomHeight, side: 'top' },
  ]

  const doorH = 8
  const rooms = quadrants.flatMap((quadrant, index) =>
    layoutRow(buckets[index], quadrant).map((room: any) => {
      const fontSize = room.w >= 132 ? 13 : 12
      const cx = room.x + room.w / 2
      const cy = room.y + room.h / 2
      const edgeY = quadrant.side === 'bottom' ? room.y + room.h : room.y
      const dw = Math.max(16, Math.min(34, room.w * 0.55))
      return {
        ...room,
        cx,
        cy,
        fontSize,
        showMeta: room.w >= 92 && room.h >= 60,
        label: fitLabel(room.name, room.w - 14, fontSize),
        door: { x: cx - dw / 2, y: edgeY - doorH / 2, w: dw, h: doorH },
      }
    }),
  )

  return {
    width: PLAN.w,
    height: PLAN.h + PLAN.entrance,
    walls: { x: PLAN.wall / 2, y: PLAN.wall / 2, w: PLAN.w - PLAN.wall, h: PLAN.h - PLAN.wall },
    corridors,
    rooms,
    entrance: {
      x: centerX,
      doorY: inner.y + inner.h,
      arrowTop: PLAN.h + 6,
      arrowBottom: PLAN.h + 42,
      labelX: centerX + 16,
      labelY: PLAN.h + 44,
    },
  }
})

const isRoomActive = (hallId: string) =>
  selected.value?.hallId === hallId || highlightHall.value === hallId

const focusHall = (hallId: string) => {
  highlightHall.value = hallId
  if (import.meta.client) {
    const el = document.getElementById(`hall-${hallId}`)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    setTimeout(() => { if (highlightHall.value === hallId) highlightHall.value = '' }, 2500)
  }
}

// --- Выбор окна и форма ------------------------------------------------------
const selected = ref<{ hallId: string, hallName: string, window: AvailabilityWindow } | null>(null)

const isSelected = (hallId: string, window: AvailabilityWindow) =>
  selected.value?.hallId === hallId && selected.value?.window?.startsAt === window.startsAt

const select = (hall: HallAvailability, window: AvailabilityWindow) => {
  selected.value = { hallId: hall.hallId, hallName: hall.name, window }
  preview.value = { total: window.price, breakdown: [], discount: 0 }
  promoError.value = ''
  scrollTarget.value = 'booking'
}

// Окраска формы под выбранный зал. eve-ui считает производные акцентные
// переменные (hover, текст, рамку, 30%-поверхность) только там, где объявлен
// класс `theme-scope`; поэтому обёртку помечаем им, а подменяем лишь исходные
// компоненты HSL — дальше eve-ui пересчитывает всё сам.
const selectedHallColor = computed(() => {
  if (!selected.value) return ''
  return hallsAvailability.value.find(h => h.hallId === selected.value?.hallId)?.color || ''
})

/** HEX зала → компоненты HSL: eve-ui сам пересчитает hover/focus/border/on-accent. */
function hexToHsl(hex: string): { h: number, s: number, l: number } | null {
  const value = String(hex).trim().replace('#', '')
  const full = value.length === 3 ? value.split('').map(c => c + c).join('') : value
  if (!/^[0-9a-f]{6}$/i.test(full)) return null
  const r = parseInt(full.slice(0, 2), 16) / 255
  const g = parseInt(full.slice(2, 4), 16) / 255
  const b = parseInt(full.slice(4, 6), 16) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  let h = 0
  let s = 0
  if (d) {
    s = d / (1 - Math.abs(2 * l - 1))
    if (max === r) h = ((g - b) / d) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h = ((h * 60) + 360) % 360
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) }
}

const accentStyle = computed<Record<string, string>>(() => {
  const hsl = hexToHsl(selectedHallColor.value)
  if (!hsl) return {}
  return {
    '--color-accent-h': String(hsl.h),
    '--color-accent-s': `${hsl.s}%`,
    '--color-accent-l': `${hsl.l}%`,
  }
})

// --- Предпросмотр цены и промокод -------------------------------------------
const form = reactive({
  clientName: '',
  clientPhone: '',
  comment: '',
  promoCode: '',
})

const preview = ref<{ total: number, discount?: number, breakdown?: any[], promoCode?: string | null } | null>(null)
const promoError = ref('')
const checkingPromo = ref(false)

const checkPromo = async () => {
  if (!selected.value || !form.promoCode.trim()) {
    promoError.value = ''
    if (selected.value) preview.value = { total: selected.value.window.price, breakdown: [], discount: 0 }
    return
  }
  checkingPromo.value = true
  try {
    const data = await post<any>('public/price', {
      ...businessQuery.value,
      hallId: selected.value.hallId,
      startsAt: selected.value.window.startsAt,
      endsAt: selected.value.window.endsAt,
      promoCode: form.promoCode.trim(),
    })
    if (data?.promoError) {
      promoError.value = data.promoError
      preview.value = { total: selected.value.window.price, breakdown: [], discount: 0 }
      return
    }
    promoError.value = ''
    preview.value = data
  } finally {
    checkingPromo.value = false
  }
}

// --- Отправка брони ----------------------------------------------------------
const busy = ref(false)
const done = ref<any | null>(null)

const submit = async () => {
  if (busy.value || !selected.value) return
  if (form.clientName.trim().length < 2) return toastError('Укажите имя')
  if (form.clientPhone.trim().length < 5) return toastError('Укажите телефон')

  busy.value = true
  try {
    const data = await post<any>('public/book', {
      ...businessQuery.value,
      hallId: selected.value.hallId,
      startsAt: selected.value.window.startsAt,
      endsAt: selected.value.window.endsAt,
      clientName: form.clientName.trim(),
      clientPhone: form.clientPhone.trim(),
      comment: form.comment.trim() || undefined,
      promoCode: form.promoCode.trim() || undefined,
      idempotencyKey: `${slug.value}:${selected.value.hallId}:${selected.value.window.startsAt}:${Date.now()}`,
    })
    done.value = data?.booking || null
    success('Бронь оформлена')
    await refreshNuxtData(availabilityKey.value)
  } finally {
    busy.value = false
  }
}

const reset = () => {
  done.value = null
  selected.value = null
  preview.value = null
  promoError.value = ''
  form.comment = ''
  form.promoCode = ''
}

const footerNote = computed(() => {
  const phone = business.value?.contacts?.phone
  return phone
    ? `Бронирование работает круглосуточно. Вопросы: ${phone}`
    : 'Бронирование работает круглосуточно.'
})

useHead(() => ({
  title: business.value ? `${business.value.name} — онлайн-бронь` : 'Онлайн-бронь',
}))
</script>

<template lang="pug">
.wrap.theme-scope(:style="accentStyle")
  //- Шапка бизнеса ------------------------------------------------------------
  header.biz(:class="{ 'biz-hero': heroContent?.imageUrl }" :style="heroStyle")
    .biz-main
      Eyebrow Онлайн-бронирование
      h1.biz-name {{ heroTitle }}
      p.biz-sub {{ heroSubtitle }}
    .biz-contacts(v-if="business")
      a.contact(v-if="contactInfo.phone" :href="`tel:${contactInfo.phone}`")
        Icon(name="mdi:phone")
        span {{ contactInfo.phone }}
      a.contact(v-if="contactInfo.email" :href="`mailto:${contactInfo.email}`")
        Icon(name="mdi:envelope-outline")
        span {{ contactInfo.email }}
      .contact(v-if="contactInfo.address")
        Icon(name="mdi:map-marker-outline")
        span {{ contactInfo.address }}
      .contact(v-if="contactInfo.hours")
        Icon(name="mdi:clock-outline")
        span {{ contactInfo.hours }}

  //- Ошибка загрузки ----------------------------------------------------------
  DashboardEmpty(
    v-if="cardError"
    icon="mdi:store-alert-outline"
    title="Бизнес не найден"
    text="Проверьте адрес: возможно, у этого зала ещё нет публичной страницы брони."
  )

  template(v-else)
    //- Подтверждение ---------------------------------------------------------
    Card(type="alpha").confirm(v-if="done")
      .confirm-icon
        Icon(name="mdi:check-circle-outline")
      h2.confirm-title Бронь оформлена
      p.confirm-text Мы сохранили вашу заявку. Зал ждёт вас в выбранное время.
      dl.confirm-facts
        .fact
          dt Зал
          dd {{ done.hallName || selected?.hallName }}
        .fact
          dt Время
          dd {{ formatRange(done.startsAt, done.endsAt, tz) }}
        .fact
          dt Стоимость
          dd {{ formatMoney(done.total, done.currency || currency) }}
      .confirm-actions
        Button(type="primary" @click="reset") Забронировать ещё

    //- Основной поток --------------------------------------------------------
    .grid(v-else)
      section.picker
        Card(type="alpha").schema
          button.schema-head(type="button" @click="schemaOpen = !schemaOpen")
            span.schema-title
              Icon(name="mdi:floor-plan")
              span Схема залов
            span.schema-aside
              span.schema-count {{ halls.length }} залов
              Icon.schema-chevron(:name="schemaOpen ? 'mdi:chevron-up' : 'mdi:chevron-down'")
          .schema-body(v-if="schemaOpen")
            svg.floor-plan(:viewBox="`0 0 ${schemaFloor.width} ${schemaFloor.height}`")
              defs
                pattern(
                  :id="PLAN_GRID_ID"
                  width="20"
                  height="20"
                  patternUnits="userSpaceOnUse"
                )
                  path.grid-line(d="M 20 0 L 0 0 0 20")
              rect.blueprint(
                x="0"
                y="0"
                :width="PLAN.w"
                :height="PLAN.h"
                :fill="`url(#${PLAN_GRID_ID})`"
              )
              rect.corridor(
                v-for="(band, index) in schemaFloor.corridors"
                :key="`corridor-${index}`"
                :x="band.x"
                :y="band.y"
                :width="band.w"
                :height="band.h"
              )
              g.room(
                v-for="room in schemaFloor.rooms"
                :key="room.id"
                :class="{ active: isRoomActive(room.id), offline: !room.online }"
                @click="focusHall(room.id)"
              )
                rect.room-shape(
                  :x="room.x"
                  :y="room.y"
                  :width="room.w"
                  :height="room.h"
                  :fill="room.color"
                )
                text.room-name(
                  :x="room.cx"
                  :y="room.showMeta ? room.cy - 8 : room.cy"
                  :fill="inkOn(room.color)"
                  :font-size="room.fontSize"
                ) {{ room.label }}
                text.room-meta(
                  v-if="room.showMeta && room.meta"
                  :x="room.cx"
                  :y="room.cy + 12"
                  :fill="inkOn(room.color)"
                ) {{ room.meta }}
              g.doors
                rect.door(
                  v-for="room in schemaFloor.rooms"
                  :key="`door-${room.id}`"
                  :x="room.door.x"
                  :y="room.door.y"
                  :width="room.door.w"
                  :height="room.door.h"
                  rx="2"
                )
              rect.walls(
                :x="schemaFloor.walls.x"
                :y="schemaFloor.walls.y"
                :width="schemaFloor.walls.w"
                :height="schemaFloor.walls.h"
                rx="10"
              )
              rect.door(
                :x="schemaFloor.entrance.x - 20"
                :y="schemaFloor.entrance.doorY - 4"
                width="40"
                height="8"
                rx="2"
              )
              path.arrow-shaft(:d="`M ${schemaFloor.entrance.x},${schemaFloor.entrance.arrowBottom} L ${schemaFloor.entrance.x},${schemaFloor.entrance.arrowTop}`")
              path.arrow-head(:d="`M ${schemaFloor.entrance.x - 7},${schemaFloor.entrance.arrowTop + 8} L ${schemaFloor.entrance.x},${schemaFloor.entrance.arrowTop - 6} L ${schemaFloor.entrance.x + 7},${schemaFloor.entrance.arrowTop + 8} Z`")
              text.entrance-label(:x="schemaFloor.entrance.labelX" :y="schemaFloor.entrance.labelY") Вход
            .schema-legend
              span.legend-item
                span.legend-dot
                span Цвет зала
              span.legend-item
                span.legend-corridor
                span Коридор
              span.legend-item
                span.legend-dash
                span Недоступен онлайн

        Card(type="alpha").controls-card
          .controls-row
            EInput(v-model="date" type="date" label="Дата")
            ESelect(v-model="durationMinutes" label="Длительность" :options="durationOptions")

        .loading(v-if="loadingAvailability")
          Icon(name="mdi:loading")
          span Загружаем свободные окна…

        template(v-else)
          Card(v-for="hall in hallsAvailability" :id="'hall-' + hall.hallId" :key="hall.hallId" type="alpha").hall
            .hall-head
              .hall-title
                span.hall-dot(:style="{ backgroundColor: hall.color || 'var(--color-accent)' }")
                span.hall-name {{ hall.name }}
              .hall-meta(v-if="hall.capacity || hall.areaM2")
                span(v-if="hall.capacity") ~{{ hall.capacity }} чел.
                span(v-if="hall.areaM2") {{ hall.areaM2 }} м²
              span.hall-step(v-if="hall.slotStepMinutes") шаг {{ hall.slotStepMinutes }} мин
            .windows(v-if="hall.windows.length")
              button.window(
                v-for="w in hall.windows"
                :key="w.startsAt"
                type="button"
                :class="{ active: isSelected(hall.hallId, w) }"
                @click="select(hall, w)"
              )
                span.window-time {{ formatTime(w.startsAt, tz) }}–{{ formatTime(w.endsAt, tz) }}
                span.window-price {{ formatMoney(w.price, currency) }}
            p.hall-empty(v-else) На эту дату свободного времени нет.

          DashboardEmpty(
            v-if="!hallsAvailability.length"
            icon="mdi:calendar-remove-outline"
            title="Нет доступных залов"
            text="Для этого бизнеса пока не открыто онлайн-бронирование."
          )

      //- Форма брони ---------------------------------------------------------
      aside.summary
        Card(type="gamma").summary-card
          Eyebrow Ваша бронь
          template(v-if="selected")
            .summary-hall {{ selected.hallName }}
            .summary-time {{ formatRange(selected.window.startsAt, selected.window.endsAt, tz) }}
            .summary-duration {{ durationLabel(selected.window.durationMinutes) }}

            EInput(v-model="form.clientName" label="Имя" placeholder="Как вас зовут")
            EInput(v-model="form.clientPhone" type="tel" label="Телефон" placeholder="+7 999 000-00-00")
            EInput(
              v-model="form.promoCode"
              label="Промокод"
              placeholder="Если есть"
              @blur="checkPromo"
            )
            .promo-error(v-if="promoError") {{ promoError }}
            ETextarea(v-model="form.comment" label="Комментарий" :rows="2")

            .total
              span.total-label Итого
              span.total-value {{ formatMoney(preview?.total ?? selected.window.price, currency) }}
              .total-discount(v-if="preview?.discount") скидка {{ formatMoney(preview.discount, currency) }}

            Button.cta(type="primary" :disabled="busy" @click="submit") Забронировать

          .summary-placeholder(v-else)
            Icon(name="mdi:hand-pointing-left")
            p Выберите свободное окно слева — здесь появится форма брони.

    //- Контентные блоки страницы (ТЗ 3.6.1) -----------------------------------
    .content(v-if="pageBlocks.length")
      Card.content-block(v-for="block in pageBlocks" :key="block._id" type="alpha")
        template(v-if="block.type === 'about'")
          h2.content-title {{ block.content.title || 'О нас' }}
          p.content-text {{ block.content.text }}
        template(v-else-if="block.type === 'gallery'")
          h2.content-title {{ block.content.title || 'Галерея' }}
          .gallery(v-if="(block.content.images || []).length")
            img.gallery-item(
              v-for="(image, index) in block.content.images"
              :key="index"
              :src="image"
              :alt="`${business?.name || ''} — фото ${index + 1}`"
              loading="lazy"
            )
          p.content-text(v-else) Фотографии скоро появятся.
        template(v-else-if="block.type === 'faq'")
          h2.content-title {{ block.content.title || 'Частые вопросы' }}
          details.faq(v-for="(item, index) in (block.content.items || [])" :key="index")
            summary.faq-q {{ item.question }}
            p.faq-a {{ item.answer }}

  footer.note
    span {{ footerNote }}
</template>

<style lang="stylus" scoped>
.wrap
  width 100%
  max-width 76rem
  margin 0 auto
  padding calc(var(--navbar-height) + 3rem) 2rem 4rem

// --- Шапка бизнеса ----------------------------------------------------------
.biz
  display flex
  flex-wrap wrap
  align-items flex-end
  justify-content space-between
  gap 1.5rem
  margin-bottom 2rem

.biz-name
  margin 0.35rem 0 0.5rem
  font-size clamp(1.8rem, 4vw, 2.8rem)
  font-weight 700
  line-height 1.1
  color var(--color-text)

.biz-sub
  max-width 34rem
  font-size 1rem
  line-height 1.55
  color var(--color-text-muted)

.biz-contacts
  display flex
  flex-direction column
  gap 0.5rem

.contact
  display inline-flex
  align-items center
  gap 0.5rem
  color var(--color-text)
  text-decoration none
  font-size 0.95rem
  :deep(svg)
    color var(--color-main-text)

// --- Схема здания -----------------------------------------------------------
.schema
  --color-plan-wall unquote('color-mix(in oklab, var(--color-text) 58%, transparent)')
  --color-plan-grid unquote('color-mix(in oklab, var(--color-main-border) 60%, transparent)')
  margin-bottom 1rem

.schema-head
  display flex
  align-items center
  gap 0.6rem
  width 100%
  padding 0
  border none
  background none
  color var(--color-text)
  font-family var(--font-family-main)
  font-size var(--type-md)
  font-weight 600
  text-align left
  cursor pointer

.schema-title
  display inline-flex
  align-items center
  gap 0.5rem

.schema-aside
  display inline-flex
  align-items center
  gap 0.5rem
  margin-left auto
  font-size var(--type-sm)
  font-weight 500
  color var(--color-text-muted)

.schema-body
  margin-top 1rem
  display flex
  flex-direction column
  gap 1rem

.floor-plan
  width 100%
  height auto
  max-height 26rem
  border-radius 0.75rem
  background-color var(--color-surface)

.grid-line
  fill none
  stroke var(--color-plan-grid)
  stroke-width 1

.walls
  fill none
  stroke var(--color-plan-wall)
  stroke-width 6
  stroke-linejoin round

.corridor
  fill var(--color-surface-muted)
  stroke none

.room
  cursor pointer
  .room-shape
    transition filter 0.15s ease
    stroke var(--color-plan-wall)
    stroke-width 2
    stroke-linejoin round
  &:hover .room-shape
    filter brightness(1.08)
  &.offline .room-shape
    fill-opacity 0.4
    stroke-dasharray 6 4
  &.active .room-shape
    stroke var(--color-text)
    stroke-width 3.5

.room-name
  font-weight 600
  text-anchor middle
  dominant-baseline middle
  pointer-events none

.room-meta
  font-size 10px
  text-anchor middle
  dominant-baseline middle
  opacity 0.9
  pointer-events none

.door
  fill var(--color-card-background)

.arrow-shaft
  stroke var(--color-accent)
  stroke-width 2
  stroke-linecap round

.arrow-head
  fill var(--color-accent)

.entrance-label
  fill var(--color-accent)
  font-size 12px
  font-weight 600
  dominant-baseline middle

.schema-legend
  display flex
  flex-wrap wrap
  gap 0.35rem 1.25rem
  font-size var(--type-sm)
  color var(--color-text-muted)

.legend-item
  display inline-flex
  align-items center
  gap 0.45rem

.legend-dot
  width 0.8rem
  height 0.8rem
  border-radius 0.2rem
  background-image linear-gradient(135deg, var(--color-accent), var(--color-main))

.legend-corridor
  width 0.9rem
  height 0.8rem
  border-radius 0.2rem
  background-color var(--color-surface-muted)
  border 1px solid var(--color-main-border)

.legend-dash
  width 0.9rem
  height 0.8rem
  border-radius 0.2rem
  border 2px dashed var(--color-text-muted)
  opacity 0.7

// --- Сетка ------------------------------------------------------------------
.grid
  display grid
  grid-template-columns minmax(0, 2fr) minmax(18rem, 1fr)
  gap 1.5rem
  align-items start

// --- Выбор зала и окна ------------------------------------------------------
.controls-card
  margin-bottom 1rem

.controls-row
  display grid
  grid-template-columns repeat(auto-fit, minmax(9rem, 1fr))
  gap 1rem
  align-items end

.loading
  display flex
  align-items center
  gap 0.6rem
  padding 2rem
  color var(--color-text-muted)
  :deep(svg)
    animation spin 1s linear infinite

@keyframes spin
  to
    transform rotate(360deg)

.hall
  margin-bottom 1rem

.hall-head
  display flex
  flex-wrap wrap
  align-items center
  gap 0.6rem 1rem
  margin-bottom 0.75rem

.hall-title
  display flex
  align-items center
  gap 0.6rem

.hall-dot
  width 0.8rem
  height 0.8rem
  border-radius 50%

.hall-name
  font-weight 600
  font-size var(--type-lg)

.hall-meta
  display flex
  align-items center
  gap 0.5rem
  font-size 0.8rem
  color var(--color-text-muted)
  span + span::before
    content '·'
    margin-right 0.5rem

.hall-step
  margin-left auto
  font-size 0.8rem
  color var(--color-text-muted)

.windows
  display flex
  flex-wrap wrap
  gap 0.5rem

.window
  display flex
  flex-direction column
  gap 0.15rem
  padding 0.5rem 0.75rem
  border 1px solid var(--color-main-border)
  border-radius 0.6rem
  background-color var(--color-surface)
  color var(--color-text)
  cursor pointer
  transition 0.15s ease
  &:hover
    border-color var(--color-accent)
  &.active
    border-color var(--color-accent)
    background-color unquote('color-mix(in oklab, var(--color-accent) 18%, transparent)')

.window-time
  font-size 0.9rem
  font-weight 600

.window-price
  font-size 0.8rem
  color var(--color-text-muted)

.hall-empty
  margin 0
  font-size 0.9rem
  color var(--color-text-muted)

// --- Форма ------------------------------------------------------------------
.summary
  position sticky
  top calc(var(--navbar-height) + 1rem)

.summary-card
  display flex
  flex-direction column
  gap 0.75rem

.summary-hall
  font-size var(--type-lg)
  font-weight 600

.summary-time
  color var(--color-text)
  font-weight 500

.summary-duration
  font-size 0.85rem
  color var(--color-on-secondary)

.promo-error
  margin-top -0.35rem
  font-size 0.8rem
  color var(--color-danger)

.total
  display flex
  align-items baseline
  justify-content space-between
  gap 0.5rem
  margin-top 0.25rem
  padding-top 0.75rem
  border-top 1px solid var(--color-main-border)
  flex-wrap wrap

.total-label
  font-size 0.9rem
  color var(--color-text-muted)

.total-value
  font-size 1.6rem
  font-weight 700

.total-discount
  width 100%
  font-size 0.8rem
  color var(--color-success)

.cta
  width 100%
  margin-top 0.25rem

.summary-placeholder
  display flex
  flex-direction column
  align-items center
  gap 0.6rem
  padding 1.5rem 0.5rem
  text-align center
  color var(--color-on-secondary)
  :deep(svg)
    font-size 2rem
    color var(--color-main-text)

// --- Подтверждение ----------------------------------------------------------
.confirm
  max-width 40rem
  margin 2rem auto
  display flex
  flex-direction column
  align-items center
  gap 0.75rem
  text-align center

.confirm-icon
  :deep(svg)
    font-size 3rem
    color var(--color-success)

.confirm-title
  margin 0
  font-size var(--type-2xl)

.confirm-text
  margin 0
  color var(--color-text-muted)

.confirm-facts
  display grid
  grid-template-columns repeat(auto-fit, minmax(9rem, 1fr))
  gap 0.75rem 1.5rem
  width 100%
  margin 1rem 0
  text-align left
  .fact
    display flex
    flex-direction column
  dt
    font-size 0.75rem
    color var(--color-text-muted)
  dd
    margin 0
    font-weight 600

.confirm-actions
  margin-top 0.5rem

// --- Подвал -----------------------------------------------------------------
.note
  margin-top 2.5rem
  text-align center
  font-size 0.85rem
  color var(--color-text-muted)

// --- Обложка из контента ----------------------------------------------------
.biz-hero
  position relative
  padding 2rem
  border-radius var(--radius-lg, 1rem)
  background-size cover
  background-position center
  overflow hidden
  &::after
    content ''
    position absolute
    top 0
    right 0
    bottom 0
    left 0
    background linear-gradient(180deg, unquote('color-mix(in oklab, #000 35%, transparent)'), unquote('color-mix(in oklab, #000 60%, transparent)'))
  > *
    position relative
    z-index 1
  .biz-name
    color #fff
  .biz-sub
    color unquote('color-mix(in oklab, #fff 88%, transparent)')
  .contact
    color #fff
    :deep(svg)
      color #fff

// --- Контентные блоки страницы ----------------------------------------------
.content
  display flex
  flex-direction column
  gap 1rem
  margin-top 1.5rem

.content-title
  margin 0 0 0.6rem
  font-size var(--type-xl)

.content-text
  margin 0
  line-height 1.6
  color var(--color-text)

.gallery
  display grid
  grid-template-columns repeat(auto-fill, minmax(12rem, 1fr))
  gap 0.75rem

.gallery-item
  width 100%
  height 11rem
  object-fit cover
  border-radius 0.6rem
  background-color var(--color-surface-muted)

.faq
  padding 0.75rem 0
  border-top 1px solid var(--color-main-border)
  &:first-of-type
    border-top none
    padding-top 0

.faq-q
  font-weight 600
  cursor pointer

.faq-a
  margin 0.5rem 0 0
  color var(--color-text-muted)
  line-height 1.55

@media (max-width: 900px)
  .grid
    grid-template-columns 1fr
  .summary
    position static
</style>
