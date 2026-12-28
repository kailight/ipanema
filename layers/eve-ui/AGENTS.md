# layers/eve-ui

The design system shared by Somatrix and any other app that extends this layer. It is
**domain-neutral**: no services, orders, bookings, commerce, transport or site branding.

## Theme contract

An app themes eve-ui with **exactly seven values, nothing else**:

```css
--color-main-h
--color-main-s
--color-main-l
--color-accent-shift   /* hue rotation for the second colour; 0 = same as main */
--theme-contrast       /* text-ink contrast, 0 soft - 100 strong; 50 = default */
--font-size-base
--space-scale
```

`--color-accent-shift` is the only input for the second colour: the accent reuses the
main saturation and lightness and rotates the hue by this many degrees (+30 analogous,
+60/-60 neighbouring, +120 triadic, +150 split-complementary, +180 complementary). The
default `0` makes `--color-accent` identical to `--color-main`, so a single-colour theme
is unchanged.

`--theme-contrast` is the text-ink slider: `calculated.css` maps 0–100 onto the lightness
of `--color-text`, `--color-text-muted` and `--color-main-text`. `50` is the default and
reproduces the plain inks, so an app that never sets it looks unchanged. It never moves
surfaces, borders, links or the 30% band.

`--color-main` is a **fill** (buttons, chips, borders, glows, status signals), so it stays
put when the visitor drags the contrast slider. Main-coloured *text* — headings, eyebrows,
labels, numbers — uses `--color-main-text` (and `--color-main-text-hover` on hover), which is
the same hue at the scheme's `--color-main-l` at contrast 50 and moves around it otherwise.
Status tokens (`--color-task-*`, `--color-success`) deliberately keep the raw
`--color-main-l`: they are signals, not body ink.

Everything else is derived by this layer. Do **not** override a derived token in an app
theme file or layout: `--color-main`, `--color-main-hover/-active/-soft/-soft-raised/-border/-focus/-haze`,
`--color-accent*`, `--color-secondary-surface`,
`--color-surface*`, `--color-card-background`, `--color-text*`, `--color-on-*`, `--color-hl*`,
`--color-link*`, `--color-soft`, `--color-disabled`, `--dialog-*`, `--background-color-*`,
`--font-color-*`, the `--type-*` scale, `--control-*` (colours, height,
radius, padding, label sizes) and the status colours (`--color-success*`, `--color-warning*`,
`--color-danger*`).

If a derived value is wrong — a low-saturation accent collapsing to gray in
`--color-main-soft`, an unreadable ink on a filled surface, a control that does not fit the
text — fix the formula or the default **here**, in `base.css` or `calculated.css`. An
app-local override hides the bug and the next app inherits it.

Light vs dark is a layer concern too, but it is not a token: `calculated.css` defines every
surface and text colour as a `light-dark()` pair and the standard `color-scheme` property
selects one. An app opts into the light sheet with `color-scheme: light` on its layout root
(default is dark). It never paints surfaces by hand or overrides `--color-surface` or
`--color-text`.

`--font-size-base` is the root text size: `design-system.styl` applies it to `<html>`, so
site text written in rem and every control dimension (height, label, radius, icons) scale
together. Change the base size, not individual control sizes.

The only app-owned values outside these six are content tokens eve-ui does not define
(for example an app's section palettes). They must not shadow an eve-ui token name.

The theme lab at `/demos/eve-ui` is the one preview surface: each panel sets only the
six raw inputs (plus `color-scheme`) on its own `.theme-scope`. It must not override a
derived token either; if a preview needs one, implement the value in this layer first.

## What lives here

- `app/assets/css/base.css` — the raw semantic token schema (`--color-*`, `--control-*`,
  typography and spacing defaults). These names are the contract the apps extend.
- `app/assets/css/calculated.css` — tokens derived from the raw inputs (HSL/OKLab mixes,
  shades, borders). Add derived values here, not in the apps. The selectors also include
  `.theme-scope`, so any nested element with that class recomputes the semantic tokens from
  its own `--color-main-h/s/l` (and other raw) values.
- `app/assets/css/design-system.styl` — the shared control/component system.
- `app/components/` — primitives auto-imported by Nuxt: `Button`, `Input`, `Select`,
  `Checkbox(es)`, `Switch`, `Card`, `Table`, `Tabs`, `Dialog`, `ConfirmDialog`, `Toaster`,
  `Page`, `Label`, `Textarea`, `HScrollable`, ... The `E/` subfolder adds the `E` prefix
  (`E/Select.vue` → `ESelect`, `E/Button.vue` → `EButton`).
- `ESlider` (`modelValue`, `min`, `max`, `step`, `label`, `hint`, `suffix`, `format`,
  `showValue`, `disabled`, `scale`) is the themed range control: it fills with
  `--color-accent`, tracks `--color-main-border`, shows the value in the label row and emits
  a number. Use it anywhere a raw `input[type=range]` would otherwise be styled by hand.
- `EComboBox` (`modelValue`, `options`, `label`, `placeholder`, `hint`, `minChars`,
  `maxResults`, `disabled`, `scale`, `teleportTo`) is the filterable dropdown: a text input
  narrows the list as you type, supports arrow keys/Enter/Escape and emits `select` with the
  chosen option. `options` may be `{ value, title }` objects or plain strings; the model
  value is the option title. The list is teleported like `ESelect`, so pass `teleport-to`
  only for a stable theme scope.
- `ECalendar` renders from the eve-ui control tokens (`--control-background-color`,
  `--control-text-color`, `--control-border-color`, `--color-success`/`--color-warning`),
  so it follows any theme (including a `.theme-scope`) instead of assuming a light sheet.
  It is capped at `--calendar-max-width` (22rem): the popup in `EInput type="calendar"` takes
  the field width, and without the cap a wide desktop field turns the seven day squares into
  slabs. 22rem is the smallest value that still fills a 360 px phone field exactly, so raise it
  only if you want bigger cells, not to fix phone layout. Override the token on a `.theme-scope`
  to retune. A calendar built in an app layer repeats the same mapping.
- `ConfirmDialog` (`modelValue`, `title` = "Warning", `message`, `cancelLabel`,
  `confirmLabel`, `busy`) is `Dialog` with a fixed footer: light cancel on the left, danger
  confirm on the right. It takes plain strings — pass localized labels from the app.
- `ETextarea` takes `readonly` for generated output (snippets, computed values): the field
  keeps the normal control surface and selectable text instead of the disabled palette.
- `app/composables/` — `useBreakpoint`, `useToaster`, `useModals`, `useInview`,
  `useGlobalTotal`, `useEveSortables`, `useSortableCollection`, `useTemplateColors`.
- `app/layouts/default.vue` — a minimal layer layout.
- `app/utils/controlScale.ts`, `app/utils/HScrollable.ts` — sizing/scroll helpers.

## Rules

- Token names are owned here. Apps set only the six theme inputs from the [theme
  contract](#theme-contract) plus the standard `color-scheme` property, and must not invent a
  parallel semantic schema.
- Keep raw theme inputs in an app theme file; keep derived values in `calculated.css`.
- The colour roles are a 60/30/10 contract built from the main hue: `--color-surface` is the
  60% background, `--color-secondary-surface` the 30% band (accent hue mixed into the sheet
  surface, so polarity is preserved), and `--color-accent` the 10% (primary CTAs, checked
  switches/checkboxes/sliders, marks). `--color-accent` rotates `--color-main-h` by
  `--color-accent-shift`; with the default `0` it equals `--color-main`. The accent ramp
  mirrors the main one (`-hover`, `-active`, `-focus`, `-haze`) and adds
  `--color-accent-border`, the accent counterpart of `--color-main-border` for blocks whose
  edge should read as the second colour. The accent seeds live in `calculated.css` (not
  `base.css`) so `.theme-scope` recomputes them.
- `--color-link` keeps the main hue, but its OKLCH lightness is clamped (light: 0.28–0.48,
  dark: 0.72–0.95) so an extreme main cannot hand back an unreadable link. In HSL the same
  safety net left holes — a yellow at the light clamp was still 2.4:1, a blue at the dark one
  2.7:1 — because HSL lightness does not track luminance. Clamping OKLCH L does track it: a
  sweep of 12 hues × 2 saturations × 4 lightnesses × 4 accent shifts per scheme now bottoms
  out at 5.3:1 on the light card and 4.7:1 on the dark card. Inside the range nothing changes.
- Accent used as text is `--color-accent-text`, not `--color-accent`: fills keep the raw accent
  under `--color-on-accent`, but accent ink on a light sheet sits at the AA edge (4.0:1 in the
  lab), so label-size accent text gets the same OKLCH clamp as the link (light ≤ 0.48,
  dark ≥ 0.72) and reads 6.5:1 on the light card, 8.5:1 on the dark one. `ESlider`'s value
  output is the reference use.
- Hover and active are perceptual steps, not HSL percentages: `oklch(from … calc(l ± 0.05) c h)`
  with a `light-dark()`-aware floor/ceiling, because `l ± 8%` in HSL measured 1.06:1 on cyan
  and 1.44:1 on blue for the same hover. The OKLCH step spans 1.17–1.25 across all hues, so a
  hover reads as the same emphasis at any hue. The plain HSL steps stay in `calculated.css` as
  the fallback for browsers without relative colours.
- Content on the band uses the band's own ink, not the sheet inks:
  `--color-on-secondary` (a black/white flip on the band's lightness, same trick as
  `--color-on-main`), `--color-on-secondary-muted` and `--color-on-secondary-link`. The sheet's
  `--color-text-muted` and `--color-link` are picked against `--color-surface`, so on the
  accent-mixed band they drop below AA (the light lab theme measured 3.3:1 and 3.2:1). The two
  softer inks are the sheet tokens pulled toward `--color-on-secondary`, which keeps them above
  AA on any band. `--color-on-secondary` also carries the band's body copy.
- `Card` owns its surface through `type`: `alpha` / `main` / `primary` paints
  `--color-card-background`, `gamma` / `alt` / `secondary` paints `--color-secondary-surface`
  and flips plain slot text to `--color-on-secondary`. The greek names are the originals; new
  code uses the semantic alias. `beta` (main haze), `delta` (card + shadow), `epsilon`
  (haze, card on hover) and `omicron` (transparent) are unchanged. The optional `label` string
  prints a mono reference chip straddling the card's top edge (half above, half inside) and is
  cut to 27 characters + `...` past 30. The chip fills with the card's own surface through
  `--card-label-background` (for `beta` that is the same haze the card paints, so the chip never
  invents a surface) and takes `--color-accent-text` through `--card-label-ink` — the
  contrast-clamped accent, which measures 8.5:1 dark / 6.5:1 light on `alpha` and 7.5:1 / 5.1:1
  on `beta`. Do not use `--color-main-text` here: it is a mid-tone accent and falls to 3.2:1 on a
  light card. The border is a 32% step from the fill toward the ink, which separates the chip
  from the card above and the page below. It takes the pointer and text selection (no
  `pointer-events: none`), so the usage string can be copied straight out of the gallery. It is
  for the component gallery, not for product screens. Do not repaint a card surface in an app; pass `type` and let the primitive own
  surface, radius and padding.
- Shared UI belongs in this layer. If a component needs to know about a specific site or
  a business-domain concept, it belongs in an app or an app-level domain layer instead.
- Add or change a default token carefully: every site and dashboard inherits it.
- Text drawn on a filled surface uses that fill's ink token, never a literal `#fff`:
  `--color-on-main` for `--color-main` fills and `--color-on-accent` for accent fills. Each is
  derived from its own fill (white on a dark fill, dark ink on a light one), so
  mint/sand themes stay readable; the raw `#fff` in `base.css` is only the unsupported-
  browser fallback. The flip happens at OKLCH L `0.56`, the point where white and near-black
  ink meet at roughly 4.5:1 on a neutral fill; a higher threshold handed white ink to
  mid-tones and dropped to 3.7:1. `--color-on-success`, `--color-on-warning` and
  `--color-on-danger` are
  derived the same way from their own status colour, so a filled success/badge/alert never
  forces one ink; `--color-on-alt` is the ink for `--color-alt` strips (page titles, calendar
  headers) and `--font-color-alt` aliases it. A site with a CTA accent outside `--color-main`
  (for example a gold call-to-action) defines `--color-on-cta` itself. Legacy dropdown option
  states paint `--color-on-accent` on the `--background-color-control-hl*` accent fill.
  Shadows use `--color-shadow` so a site can tint them.
- `--font-size-base` is fluid: `clamp(13px, 0.385vw + 10.69px, 18px)` — 13px on
  phones, 18px at 1900 and wider, linear between. It sets `<html>` font-size, so every rem
  in every app follows, and control padding/radius/icons derive from it too. An app or a
  `.theme-scope` can still pin one value (the theme lab does).
- Control size is driven by `--font-size-base`, the same value that sets the page text size.
  `calculated.css` derives `--control-label-font-size-base`, `--control-radius-base`,
  `--control-padding-x-base`, `--control-padding-y-base` and the icons as ratios of it.
  There is no fixed field height: a field is its text line box (`--control-font-size * 1.25`)
  plus `--control-padding-y` on each side plus the border, so growing the text grows the field
  and a row of controls stays equal. At 16px that resolves to the same 28px the old fixed
  height gave. `--space-scale` multiplies horizontal padding and gaps, and adds half as much to
  the vertical padding (`0.5 * (scale - 1)`), so the Spacing slider widens a field at half the
  rate it opens it. Cards use `clamp(0.8rem, 1.415vw + 1.1px, 1.4rem)` multiplied by
  `--space-scale`: 0.8rem on phones, 1.4rem from 1900px, linear between.
  Do not reintroduce fixed `--control-*-base` sizes or a fixed control height in `base.css`;
  those derived sizes are not an app override either.
- Control surfaces are light-dark pairs too: near-white on the light sheet, one lifted step
  above the dark page on the dark sheet. Draw field text, icons, placeholders and Quill
  chrome from `--control-text-color` / `--control-placeholder-color` / `--control-border-color`,
  never a fixed dark ink, or the control disappears when the sheet flips.

## Gotchas

- Stylus cannot parse `color-mix(in oklab, ...)` or `hsl(var(--hue), ...)` directly.
  Wrap the value in `unquote('...')` or use standard CSS property syntax (`background-color: ...`).
- Dropdown/option layers (`ESelect`, `EComboBox`) are teleported to `#layout` and positioned
  by `useFloatingOptions`. Do not go back to `position: absolute` inside the trigger: dialog
  `.content-wrapper` uses `overflow: hidden` and `z-index` cannot escape that. Pass
  `teleport-to` only when the target is a stable, clipping-free theme scope (for example the
  theme lab's panels); the default `#layout` is still the safe choice for dialogs.
- The dropdown trigger (`.pseudo-select`) must stay `position: relative`: the chevron is
  absolutely positioned against it, and without that containing block `top: 50%` resolves
  against the wrapper (label + field) and the arrow sits too high.
- Calendar and input icons live inside the field wrapper (`.field`), not the root, so they
  centre on the input itself and the calendar popup opens right below it.
- The layer extends nothing; an app layer extends this and the generic modules.
- `nuxt.config.ts` also loads `quill/dist/quill.snow.css` for the shared editor.
