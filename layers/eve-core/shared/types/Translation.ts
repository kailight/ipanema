import type Translatable from './Translatable'

export default interface Translation {
  id: string
  type: 'text'|'textarea'|'editor'|'switch'|'rich'|'gallery',
  title: Translatable
  t: Translatable
}
