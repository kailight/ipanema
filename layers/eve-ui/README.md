# eve-ui

Standalone Nuxt layer for the reusable UI kit and design system.

## Use it

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  extends: ['../layers/eve-ui']
})
```

The layer provides:

- the HSL-based color source (`--color-main-h`, `--color-main-s`, `--color-main-l`), task/heart accents, control tokens, fonts and global reset;
- scale-aware controls: `Button`, `Input`, `Select`, `Textarea`, `Label`, `LabeledField`, `Switch`, `Checkbox`, `DashboardCheckbox`, `Search`, `Editor`;
- `EButton`, `EInput`, `ESelect`, `ETextarea`, `ELabel`, `ELabeledField`, `ESearch`, `EEditor`, `ECalendar` aliases for legacy templates;
- typography: `Eyebrow` (mono/sans and spacing variants);
- layout helpers: `Card`, `CardTitle`, `Code`, `Controls`, `Dialog`, `HScrollable`, `Heading3`, `Page`, `PageTitle`, `Section`, `Table`, `Tabs`, `Toaster`;
- generic composables: `useToaster`, `useBreakpoint`, `useModals`, `useInview`, `useTemplateColors`, `useGlobalTotal`, `useSortableCollection`, `useEveSortables`.

It also provides the default layout. It expects `@vueuse/nuxt`, `@nuxt/icon`, `stylus`, `quill`, `dayjs` and `sortablejs` to be installed by the host app. The layer does not import from `layers/eve-core` or from the app.

Runtime/config and Mongo helpers live in `layers/eve-core`. App-specific sections, stores
and shell routes stay in the app.
