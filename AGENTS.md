# Ipanema

Nuxt 4 app scaffold for the Ipanema project, built on the `eve-ui` and `eve-core`
layers.

## Project facts

- **Dev:** `pnpm dev` → `http://localhost:3021` (`.env.dev`); build/prod use `.env`.
- **Stack:** Nuxt 4 (SSR) + Pinia + MongoDB + Stylus/Pug, same as Somatrix.
- **Database:** `ipanema` on `mongodb://127.0.0.1:27017`; `APP_ID=IPN` scopes
  config, pages and sections.
- **Layers:** `layers/eve-ui` (design system) and `layers/eve-core` (platform) are
  **copies** taken from `C:\dev\somatrix`, which follows the same stack as
  nvibes and Handshake. Keep copies in sync manually; never edit another repo
  from here. Each layer has its own `AGENTS.md` — read the layer guide before
  changing it.
- **eve-core version:** `0.2.1`, in `layers/eve-core/shared/version.ts`; history is
  in `layers/eve-core/CHANGELOG.md`; the running copy reports itself at
  `/api/eve-core/version`.
- **Security:** `securityLevel: 9` (scrypt hashes, server-side `sessions`,
  HTTP-only `IPN-session` cookie). Never lower it.
- **Deploy:** not set up. Do not push or deploy without a direct instruction.

## Conventions

- Domain behaviour belongs in this app (`app/`, `server/`) or in an app-level
  domain layer; `eve-*` layers stay domain-neutral.
- `server/api/app/init.ts` is the bootstrap payload the client stores expect
  (config, languages, sections, pages, account).
- Keep public copy, branding and one-off components in `app/`; use the eve-ui
  primitives rather than new UI frameworks.
- Layout is mobile-first; Pug templates, Stylus styles, scoped selectors.

## Gotchas

- eve-core boots and logs `The site is not configured` until a `configs` document
  with `Source: 'IPN'` exists; nothing is seeded automatically.
- Persisted Pinia stores use the `IPN-` cookie prefix, so clearing cookies logs
  the user out and drops drafts.
