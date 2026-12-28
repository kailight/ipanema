import type ID from './ID'
import type Translatable from './Translatable'

export default interface Page {
  _id?: ID
  Source: string
  slug: string
  title?: Translatable
  enabled?: boolean
  weight?: number
  indexable?: boolean
}
