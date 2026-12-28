/**
 * A string that has a value per language.
 *
 * Somatrix launches in Russian only, so `en` is optional: a record may carry
 * just `ru` and the UI falls back to it. English can be added later by filling
 * the same object — no schema change, no second content model.
 */
export default interface Translatable {
  en?: string
  es?: string
  ru?: string
  fr?: string
  it?: string
  [key: string]: string | undefined
}
