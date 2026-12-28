<script lang="ts" setup>
// `type` picks the surface. The greek names are the originals; the semantic
// aliases are what new code should use:
//   alpha / main / primary    -> --color-card-background (the sheet card)
//   gamma / alt / secondary   -> --color-secondary-surface (the 30% surface)
// `label` prints a small reference chip straddling the top edge. It exists for
// component galleries; a product card never passes it. Long labels are cut to
// 27 characters + "..." so the chip never exceeds 30.
const SURFACES: Record<string, string> = {
  main: 'alpha',
  primary: 'alpha',
  alt: 'gamma',
  secondary: 'gamma'
}

const LABEL_MAX = 30

const props = defineProps({
  type: { type: String, default: 'alpha' },
  label: { type: String, default: '' },
  scrollable: { type: [Boolean, String], default: undefined }
})

const typeClass = computed(() => SURFACES[props.type] || props.type)
const labelText = computed(() =>
  props.label.length > LABEL_MAX ? `${props.label.slice(0, LABEL_MAX - 3)}...` : props.label
)
</script>

<template lang="pug">
.card(:class="typeClass" ref="$root")
  span.card-label(v-if="label" aria-hidden="true") {{ labelText }}
  slot
</template>

<style lang="stylus" scoped>
.card
  position relative
  // The gallery label paints with the card's own surface, so it always reads as
  // part of the card instead of a translucent overlay; the border steps the
  // brightness away from that surface for separation. Both are per-surface.
  --card-label-background var(--color-main-haze)
  --card-label-ink var(--color-accent-text)
  background-color var(--color-main-haze)
  // Fluid card air: 0.8rem from 600px down, 1.4rem from 1900px up, linear
  // between. `rem` also grows with the fluid base font size, so phones stay
  // tight while wide screens breathe. The spacing slider multiplies it.
  padding calc(clamp(0.8rem, 1.415vw + 1.1px, 1.4rem) * var(--space-scale))
  width 100%
  max-width 100%
  // min-height 28rem
  background-repeat no-repeat
  border-radius 2rem
  &.list-item
    padding calc(0.5rem * var(--space-scale)) calc(1rem * var(--space-scale))
  &.alpha
    --card-label-background var(--color-card-background)
    background-color var(--color-card-background)
  &.beta
    --card-label-background var(--color-main-haze)
    background-color var(--color-main-haze)
  &.gamma
    --card-label-background var(--color-secondary-surface)
    --card-label-ink var(--color-on-secondary)
    background-color var(--color-secondary-surface)
    // The 30% surface is the accent hue mixed into the sheet, so the sheet's
    // ink is swapped for the on-secondary trio. Children can still set their
    // own colour, but plain text in the slot stays readable.
    color var(--color-on-secondary)
  &.delta
    --card-label-background var(--color-card-background)
    background-color var(--color-card-background)
    box-shadow 0.1rem 0.1rem 0.7rem var(--color-shadow)
  &.epsilon
    --card-label-background var(--color-main-haze)
    background-color var(--color-main-haze)
    box-shadow none
    &:hover
      --card-label-background var(--color-card-background)
      background-color var(--color-card-background)
      box-shadow 0.1rem 0.1rem 0.7rem var(--color-shadow)
  &.omicron
    // A transparent card shows the page, so the label keeps the page surface.
    --card-label-background var(--color-surface)
    background-color transparent
    box-shadow none

// Reference chip for component galleries. It reads as code, so it uses the mono
// face and the accent ink (`--color-accent-text` is the contrast-clamped accent,
// so the chip stays above AA on every surface). It straddles the top edge (half
// above, half inside); the horizontal offset is unchanged. The fill is the
// card's own surface (never a separate overlay, so the text keeps its contrast)
// and the border is one brightness step toward the ink, which separates the chip
// from both card and page.
.card-label
  position absolute
  top 0
  right calc(0.55rem * var(--space-scale))
  z-index 1
  transform translateY(-50%)
  padding 0.2em 0.5em
  background var(--card-label-background)
  // Stylus cannot parse `color-mix(in …)` directly (`in` reads as an operator),
  // so the value is passed through unquote.
  border 1px solid unquote("color-mix(in oklab, var(--card-label-background), var(--card-label-ink) 32%)")
  border-radius 0.4em
  color var(--card-label-ink)
  font-family var(--font-family-mono)
  font-size 0.6em
  letter-spacing 0.04em
  line-height 1.5
  white-space nowrap
  // The chip is meant to be copied out of the gallery, so it takes the pointer
  // and text selection instead of ignoring input.
  pointer-events auto
  user-select text
  cursor text
</style>
