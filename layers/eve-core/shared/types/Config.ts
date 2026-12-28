import type { ID } from './ID'

/**
 * Domain-neutral application config. Commerce/domain layers extend this shape
 * with their own fields (services, categories, currencies, ...).
 */
export default interface Config {
  _id    ?: ID
  id     ?: string
  title  ?: string
  Source ?: string
  status ?: string
  site ?: {
    title        ?: string
    slogan       ?: string
    description  ?: string
    keywords     ?: string
    prependTitle ?: boolean
    appendImagesDescription ?: string
    url          ?: string
    devPort      ?: number
  }
  business ?: {
    name    ?: string
    email   ?: string
    phone   ?: string
    address ?: string
    city    ?: string
    country ?: string
  }
  mainColor ?: string
  googleAnalytics ?: {
    enabled ?: boolean
    gtagId  ?: string
  }
  trustIndex ?: {
    enabled ?: boolean
  }
  emailing ?: {
    cc  ?: string
    bcc ?: string
  }
}
