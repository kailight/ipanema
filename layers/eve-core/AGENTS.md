# layers/eve-core

**Version: 0.2.1** — this is a copy of the layer, not a package, so it has no
`package.json`. `shared/version.ts` is the single source of truth: read
`CHANGELOG.md` before merging work from another app, and bump the constant there
and record it in the changelog whenever behaviour changes. The running copy
reports itself at `/api/eve-core/version` and in the boot log.

Domain-neutral platform layer: accounts and sessions, config, languages, pages/sections,
the generic dashboard shell, Mongo helpers, store factories and the module registry.

Nothing domain-specific may live here (no services, orders, bookings, transport, payments
or branding). Business behaviour belongs in the app or in an app-level domain layer.

## What lives here

- `app/composables/` — `useApi` (fetch wrapper + `requestInProgress`), `useApp` (config,
  language, the `_()` translator), `useUser`/`useAccount(s)`, `useDashboard`, `usePage(s)`,
  `useSection(s)`, `useEveModule(s)`, `useLanguages`, `useRequests`, `useEnv`.
- `app/stores/` — Pinia stores persisted to cookies with an `APP_ID`-prefixed key:
  `UserStore`, `ConfigStore`, `AccountsStore`, `LanguagesStore`, `PagesStore`,
  `SectionsStore`.
- `app/pages/dashboard/pages.vue` and `app/pages/dashboard/page/[...slug]/sections.vue` —
  page/section editing UI; `app/components/Dashboard/Card/Page.vue` is its card.
- `server/api/` — `auth`, `config`, `account/*`, `dashboard/config/*`,
  `dashboard/section/{update,reorder,delete}`, `page/*`, `pages/all`, `sections/list`,
  `modules/*` (list/enable/install) and `eve-core/version` (the running layer version).
- `server/utils/` — `getConfig`/`setConfig`, `globalSession`, `eveModules`,
  `quickLogin`/`quickRegister`, `mcpResult`, `sortSortables`, `Err`, `NOW`,
  `securityLevel`, `password`, `session`, `rateLimit` (the security model below).
- `shared/utils/email.ts` — comma-separated email lists (CC/BCC, max 3): `splitEmailList`,
  `isValidEmail`, `checkEmailList`, `normalizeEmailList`. Generic, no business domain.
- `server/plugins/boot.ts` — process bootstrap.

## Conventions

- Aliases: `#eve-core` → this layer, `#types` → `shared/types`.
- Every app uses one Mongo database (`somatrix` in dev). Site-scoped records carry
  `Source`/`APP_ID`.
- Modules are gated by the `eveModules` collection (`enabled` + `installStatus`);
  `useEveModule(id)` / `requireEveModule(id)` drive route and dashboard visibility.
  A module may list `requiredApps` (for example `eve-gallery` requires `TA`): for those apps
  it resolves as enabled even when the global switch is off, `enable.post` rejects disabling
  it, and the Modules card does not render a switch.
- Stores use the `defineCollectionStore` / `defineEntityStore` factories from
  `app/utils/store/factories.ts`.
- Session/auth helpers run server-side only; never duplicate their logic in a page.

## Gotchas

- `useApp()._()` expects a `Translatable` (`{ ru, en? }`) or a plain string. It reads
  `language.value`, falls back to `ru` when the active language is missing, then to `en`,
  and returns an empty string when none of them exist.
- Pinia persistence is cookie-based; clearing cookies logs the user out and drops drafts.
- Account writes are split by audience: `/api/account/update` is **self-only** (session
  `_id`, profile fields, optional password) and must never accept a target `_id` or `role`
  from the body; staff edits go through an admin app's `/api/admin/account/update`, which
  applies the role hierarchy. Registration (`signUp`, `quickRegister`) always creates
  `role: 'user'`. Strip `password` from every account response.
- Avatar uploads post the original JPEG plus the square the user selected in the dialog
  (`x`, `y`, `size` query params, in original pixels). `/api/account/upload-avatar`
  auto-orients and extracts that square with `sharp` before generating the `avatar`
  preset, so the stored avatar is exactly square; without params it crops the centre.
- `compatibilityDate` and app date formats differ between layers — keep date handling in
  the shared utilities (`NOW`, `UTCNOW`) and one conversion helper per app.
