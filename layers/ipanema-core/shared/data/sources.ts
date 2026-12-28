import type { AppSource } from '#types'

/** Развёртывание платформы Ipanema. Публичная витрина и кабинеты работают под
 * одним `APP_ID = IPN`; бизнесы (тенанты) живут отдельными записями `businesses`. */
const sourcesData: Array<AppSource> = [
  {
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
    config: {
      dev: { baseUrl: '/' },
      prod: { baseUrl: '/' },
    },
    created_at: '2026-12-28 00:00:00',
    updated_at: '2026-12-28 00:00:00',
  },
]

export default sourcesData
