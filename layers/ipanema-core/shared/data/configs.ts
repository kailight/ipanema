import type { Config } from '#eve-core/shared/types'

/** Платформенный конфиг (`configs` с `Source: 'IPN'`). Он же — данные публичной
 * витрины: заголовок, описание и контакты в подвале. */
const config: Config = {
  Source: 'IPN',
  site: {
    title: 'Ipanema',
    description: 'Онлайн-аренда залов: расписание, тарифы и брони в одном окне',
    url: 'http://localhost:3021/',
    devPort: 3021,
    prependTitle: false,
  },
  business: {
    name: 'Ipanema',
    email: 'hello@ipanema.app',
    phone: '+7 000 000-00-00',
    address: 'Москва',
  },
  mainColor: '#ff783c',
  emailing: { cc: '', bcc: '' },
}

export default config
