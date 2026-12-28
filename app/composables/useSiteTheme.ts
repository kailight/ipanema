// Тема посетителя: схема, оттенок, насыщенность и контраст текста. Значения
// хранятся в cookie, поэтому SSR сразу рисует сохранённую тему и при перезагрузке
// нет вспышки базовой палитры.
const COOKIE_OPTIONS = {
  path: '/',
  sameSite: 'lax' as const,
  maxAge: 60 * 60 * 24 * 365,
}

// «Закат Ипанемы»: тёплый коралловый оттенок по умолчанию.
const DEFAULT_HUE = 18
const DEFAULT_SATURATION = 72
const DEFAULT_CONTRAST = 52

const toInt = (value: string | null | undefined, fallback: number, min: number, max: number) => {
  const parsed = Number.parseInt(String(value ?? ''), 10)
  if (Number.isNaN(parsed)) return fallback
  return Math.min(max, Math.max(min, parsed))
}

/**
 * Пульт темы в навбаре.
 *
 * `hue` пишет `--color-main-h`, `saturation` — `--color-main-s`, `contrast` —
 * `--theme-contrast` (из него eve-ui выводит чернила текста), а `scheme`
 * попадает в `color-scheme` документа, поэтому светлая и тёмная схемы
 * переключаются целиком, включая фон страницы.
 */
export default function useSiteTheme() {
  const schemeCookie = useCookie<string>('theme-scheme', COOKIE_OPTIONS)
  const hueCookie = useCookie<string>('theme-hue', COOKIE_OPTIONS)
  const saturationCookie = useCookie<string>('theme-saturation', COOKIE_OPTIONS)
  const contrastCookie = useCookie<string>('theme-contrast', COOKIE_OPTIONS)

  const scheme = useState<'light' | 'dark'>('site-theme-scheme', () => (
    schemeCookie.value === 'light' ? 'light' : 'dark'
  ))
  const hue = useState<number>('site-theme-hue', () => (
    toInt(hueCookie.value, DEFAULT_HUE, 0, 360)
  ))
  const saturation = useState<number>('site-theme-saturation', () => (
    toInt(saturationCookie.value, DEFAULT_SATURATION, 0, 100)
  ))
  const contrast = useState<number>('site-theme-contrast', () => (
    toInt(contrastCookie.value, DEFAULT_CONTRAST, 0, 100)
  ))

  watch(scheme, (value) => { schemeCookie.value = value }, { flush: 'sync' })
  watch(hue, (value) => { hueCookie.value = String(Math.round(value)) }, { flush: 'sync' })
  watch(saturation, (value) => { saturationCookie.value = String(Math.round(value)) }, { flush: 'sync' })
  watch(contrast, (value) => { contrastCookie.value = String(Math.round(value)) }, { flush: 'sync' })

  const setScheme = (value: 'light' | 'dark') => { scheme.value = value }
  const toggleScheme = () => { scheme.value = scheme.value === 'light' ? 'dark' : 'light' }
  const resetTheme = () => {
    scheme.value = 'dark'
    hue.value = DEFAULT_HUE
    saturation.value = DEFAULT_SATURATION
    contrast.value = DEFAULT_CONTRAST
  }

  return { scheme, hue, saturation, contrast, setScheme, toggleScheme, resetTheme }
}
