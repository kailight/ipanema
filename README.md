# Ipanema

Nuxt 4 app built on the `eve-ui` (design system) and `eve-core` (platform) layers
in `layers/`, with MongoDB and Pinia. Both layers are **copies** taken from the
Somatrix app; keep them in sync manually and do not edit other repos from here.

## Getting started

```bash
pnpm install
pnpm dev        # http://localhost:3021
```

- Dev config: `.env.dev` (loaded by `pnpm dev`), production: `.env`.
- Database: `ipanema` on `mongodb://127.0.0.1:27017`; `APP_ID=IPN` scopes config,
  pages and sections in Mongo.
- `securityLevel: 9` in `nuxt.config.ts`: scrypt password hashes, server-side
  sessions in the `sessions` collection and an HTTP-only `IPN-session` cookie.

eve-core's boot plugin logs an error until a `configs` document exists for
`APP_ID=IPN`; the app still serves, with an empty config.

## Layout

```
app/            app pages, layouts and global CSS
layers/eve-ui/  design system (tokens, primitives, composables)
layers/eve-core/ platform layer (accounts, sessions, config, pages, modules)
public/         static assets
server/         app-level Nitro endpoints
```
