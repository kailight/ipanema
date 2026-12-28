# eve-core changelog

`eve-core` is a **copied layer**, not a published package — the layer has no
`package.json`. Its version lives in `shared/version.ts`, and every behavioural change
bumps it there. The running version is printed by the boot plugin and exposed at
`/api/eve-core/version`.

Versioning rules:

- `0.MINOR.0` — behaviour changes, new endpoints, new options. Copies with different
  behaviour must never share a version.
- `0.MINOR.PATCH` — fixes that do not change the contract.
- When a copy is taken from another app, record the source and the version it started
  from in that app's `AGENTS.md`, then bump as work happens.

## 0.2.1 — Somatrix copy

### Fixed

- The Mongo connection ignored `DB_HOST`, `DB_PORT` and `DB_DATABASE`: it always used
  `mongodb://127.0.0.1:27017` and fell back to the donor database name. It now reads the
  same variables as the seed script, with local defaults. The process-shared globals were
  renamed from `__taino_db` / `__taino_mongo_client` to `__eve_db` / `__eve_mongo_client`.
- The stub `/api/auth` endpoint sent the donor domain in its `Auth-Server` header.

### Docs

- Layer docs, comments and the version endpoint no longer name the donor project; the
  layer describes itself as domain-neutral, and provenance stays in this changelog.

## 0.2.0 — Somatrix copy

Started from the unversioned Handshake copy (recorded below as 0.1.0).

### Added

- `securityLevel` app option (`modules/securityLevel`) with a type augmentation.
  `1` keeps the legacy behaviour; `9` switches to hashed passwords and server sessions.
- `server/utils/password.ts` — scrypt hashes in the `scrypt$salt$hash` format,
  verification, and plaintext-to-hash upgrade on sign-in.
- `server/utils/session.ts` — random server-side sessions in `sessions`, the HTTP-only
  `SM-session` (per `APP_ID`) cookie, `requireAccount`, `getSessionAccount`,
  `stripAccountSecrets`.
- `server/utils/rateLimit.ts` — in-memory, per-process attempt limiting for sign-in.
- `server/api/account/signOut.ts` and `server/api/account/me.ts`.
- Unique + TTL indexes on `sessions` at boot in strict mode.
- `shared/version.ts`, this changelog and the `/api/eve-core/version` endpoint.

### Changed

- `signIn` branches on the security level: level 1 keeps the persisted-store login,
  level 9 verifies the hash, creates a session row and sets the cookie. Both levels
  rate-limit repeated failures.
- `useStrictSecurity()` guards the temporary `Account_id` bootstrap parameter in the
  app init handler; strict apps resolve the profile from the session only.
- `Translatable.en` is optional and `_()` falls back to `ru` when `en` is missing, so a
  Russian-only deployment can ship before English copy exists.
- `Err` gained Russian strings for the account endpoints.
- The client sign-out helper calls `/api/account/signOut` before resetting the store.

### Fixed

- `createOne` treated any property shorter than three characters (`at`) as an `_id`
  field and threw while inserting check-in timestamps. Id detection now requires an
  actual `_id` suffix and a valid id string.
- `findOne` no longer logs a Mongo cast error when a caller passes an id that is not
  a valid ObjectId.

## 0.1.0 — baseline

The copy taken from the Handshake app before Somatrix work started: accounts with
plaintext passwords and a persisted Pinia cookie, config/languages/pages/sections,
the dashboard shell, Mongo helpers, store factories, the module registry.
