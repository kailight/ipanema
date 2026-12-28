import { Translatable } from "#eve-core/shared/types"
import { H3Event, getRequestHeader } from "h3";

/**
 * Server-side, localized error helper.
 *
 * The first argument is the English message (also the dictionary key). The
 * second is either an explicit language or the H3 event, so the language comes
 * from the signed-in user's cookie. The third is an array of values for `$1`,
 * `$2`, ... placeholders.
 *
 * Placeholders are expanded with one `String.replace` call and a callback.
 * The built-in regex engine finds every `$<number>` and the callback maps it to
 * `vars[number - 1]`; there is no hardcoded `$1`/`$2`/`$3` chain, repeated
 * placeholders all expand, and a value that itself contains `$1` is inserted
 * literally instead of being expanded again.
 *
 *   Err('Failed to find an order with id $1', event, [order_id])
 *   Err('Please select a payment method', event, [], { statusCode: 400 })
 */

type ErrorLanguage = 'en' | 'es' | 'ru'
type ErrorVars = Array<unknown> | Record<string, unknown>

export interface ErrOptions {
  /** Defaults to 500 to preserve existing call sites; use 400/401/403/404 where relevant. */
  statusCode?: number
}

const translations:Record<string,Translatable> = {
  'Please enter phone number': {
    en: 'Please enter phone number',
    es: 'Por favor, introduzca el número de teléfono',
  },
  'Missing Payment Method': {
    en: 'Please select payment method',
    es: 'Por favor seleccione el método de pago',
  },
  'Missing Event_id': {
    en: 'Please select event',
    es: 'Por favor seleccione el evento',
  },
  'Order not found': {
    en: 'Order not found',
    es: 'Order not found',
  },
  'Missing Account_id': {
    en: 'Account_id is missing',
    es: `Falta el Account_id`,
  },
  'Invalid phone number': {
    en: 'Phone number is not valid',
    es: `El número de teléfono no es válido`,
  },
  'Invalid email address': {
    en: 'Email address is not valid',
    es: `La dirección de correo electrónico es inválida`,
    ru: `Некорректный адрес электронной почты`,
  },
  'Too many email addresses': {
    en: 'You can add up to $1 email addresses',
    es: `Puedes añadir hasta $1 direcciones de correo`,
    ru: `Можно добавить не более $1 адресов`,
  },
  'Not authorized': {
    en: 'Not authorized',
    es: `No authorizado`,
    ru: `Нет доступа`,
  },
  'Invalid email or password': {
    en: 'Invalid email or password',
    ru: `Неверная почта или пароль`,
  },
  'Too many attempts': {
    en: 'Too many attempts. Try again later',
    ru: `Слишком много попыток. Попробуйте позже`,
  },
  'Password must be at least 10 characters': {
    en: 'Password must be at least 10 characters',
    ru: `Пароль должен быть не короче 10 символов`,
  },
  'missing-email-address': {
    en: 'Please enter your email address',
    es: 'Por favor, introduzca su dirección de correo electrónico',
  },
  'default-event-exists': {
    en: 'Default event already exists',
    es: 'Default event exists',
  },
  'Filter text is too short': {
    en: 'Filter text is too short',
    es: 'El texto del filtro es demasiado corto'
  },
  'something-went-wrong': {
    en: 'Something went wrong. Please try again a bit later',
    es: 'Algo salió mal. Inténtalo de nuevo más tarde.'
  },
  'no-service-data': {
    en: 'No Service data',
    es: 'No data del Servicio'
  },
  'no-order-data': {
    en: 'No Order data',
    es: 'No data del Ordeno'
  },
  'Arrival time is missing': {
    en: 'Arrival time is missing',
    es: 'Falta la hora de llegada'
  },
  'Starting time is missing': {
    en: 'Starting time is missing',
    es: 'Falta la hora de inicio'
  },
  'service-missing-from': {
    en: 'Starting time is missing',
    es: 'Falta la hora de inicio'
  },
  'service-missing-to': {
    en: 'Ending time is missing',
    es: 'Falta el tiempo final'
  },
  'service-missing-duration': {
    en: 'Duration is missing',
    es: 'Falta la duración'
  },
  'service-missing-days': {
    en: 'Select days of week on which this service is available',
    es: 'Seleccione los días de la semana en que este servicio está disponible.'
  },
}

/**
 * Status-code inference for existing `Err('...')` call sites.
 *
 * Call sites stay short: nobody has to add a fourth argument just to say
 * "validation failed". New or unusual messages can still override the result
 * with `{ statusCode }`.
 *
 * The text patterns are a bridge for the current English-keyed dictionary, not
 * a replacement for explicit codes. Keep overrides here for messages that do
 * not follow the common wording.
 */
const STATUS_OVERRIDES: Record<string, number> = {
  // Infrastructure/config failures, not bad requests.
  'No APP_ID': 500,
  'Config not found': 500,
  'Business config is not loaded': 500,
  'Could not add the hotel': 500,
  'something-went-wrong': 500,

  // Valid requests that are not allowed.
  'Installation is locked': 403,
  'You cannot delete your own account': 403,

  // Missing input with wording the patterns below do not catch.
  'No login or password': 400,
  'No categories': 400,
  'No services': 400,
  'No order_id': 400,
  'No service_id': 400,
  'no params.service_id': 400,
  'no params.Images': 400,
  'no name': 400,
  'service-no-slug': 400,
  'Filter text is too short': 400,

  // Conflicts.
  'default-event-exists': 409,
}

export const errorStatusCode = (code: unknown, explicit?: number) => {
  if (explicit) return explicit

  const key = String(code ?? '')
  if (key in STATUS_OVERRIDES) return STATUS_OVERRIDES[key]

  if (/\bnot found\b/i.test(key) || /\bfailed to find\b/i.test(key)) return 404
  if (/\balready exists\b/i.test(key)) return 409
  if (/^not authorized/i.test(key) || /^not allowed/i.test(key)) return 403
  if (
    /^please\b/i.test(key)
    || /\binvalid\b/i.test(key)
    || /\bis not valid\b/i.test(key)
    || /\bmissing\b/i.test(key)
    || /\bnot specified\b/i.test(key)
  ) return 400

  return 500
}

const normalizeLanguage = (value: unknown): ErrorLanguage => {
  const tag = String(value || '').trim().toLowerCase().slice(0, 2)
  if (tag === 'es') return 'es'
  if (tag === 'ru') return 'ru'
  return 'en'
}

/** Read the language from the event: language cookie, then user cookie, then Accept-Language. */
const languageFromEvent = (event: H3Event): ErrorLanguage => {
  try {
    const direct = getCookie(event, 'language')
    if (direct) return normalizeLanguage(direct)
  } catch {}

  try {
    const raw = getUserCookie(event)
    const language = raw ? JSON.parse(raw)?._data?.language : ''
    if (language) return normalizeLanguage(language)
  } catch {}

  try {
    return normalizeLanguage(getRequestHeader(event, 'accept-language'))
  } catch {
    return 'en'
  }
}

const resolveLanguage = (input?: ErrorLanguage | H3Event): ErrorLanguage => {
  if (typeof input === 'string') return normalizeLanguage(input)
  if (input && typeof input === 'object') return languageFromEvent(input)
  return 'en'
}

/**
 * Pick the translation (falling back to English), then expand `$1`, `$2`, ...
 *
 * `$n` indexes an array 1-based. For object vars, `$name` reads `vars.name`.
 * Unknown placeholders are left visible, which makes a missing value obvious in
 * a log instead of silently producing "Order  not found".
 */
export const translateError = (
  code: unknown,
  language: ErrorLanguage = 'en',
  vars: ErrorVars = [],
) => {
  const key = String(code ?? '')
  const entry = translations[key]
  const template = entry?.[language] ?? entry?.en ?? key

  return template.replace(/\$(\d+|[a-z_][a-z0-9_]*)/gi, (placeholder, name: string) => {
    const value = Array.isArray(vars)
      ? vars[Number(name) - 1]
      : vars[name]

    if (value === undefined || value === null) return placeholder
    return String(value)
  })
}

export default function Err (
  code:any,
  languageOrEvent?: ErrorLanguage | H3Event,
  vars: ErrorVars = [],
  options: ErrOptions = {},
) {
  const language = resolveLanguage(languageOrEvent)
  const message = translateError(code, language, vars)
  const statusCode = errorStatusCode(code, options.statusCode)

  // `message` carries the localized text (Nitro's dev overlay and logs),
  // `data.message` is what useApi() reads for its toast, and statusMessage stays
  // short/ASCII-friendly because Node writes it as the HTTP reason phrase.
  throw createError({
    statusCode,
    statusMessage: statusCode >= 500 ? 'Server Error' : 'Request Error',
    message,
    data: {
      code: String(code ?? ''),
      message,
    },
  })
}
