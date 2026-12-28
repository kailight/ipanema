import type ID from './ID'
import type Translatable from './Translatable'
import type Translation from './Translation'

export interface SectionOption {
  id: string
  title: Translatable
  type: string
  component?: string
  collection?: string
}

export default interface Section {
  _id?: ID
  enabled?: boolean
  readOnly?: boolean
  Source: string
  Template?: string
  weight?: number
  Page?: ID
  id: string
  vars: Record<string, any>
  title: Translatable
  translations?: Array<Translation>
  options?: Array<SectionOption>
}
