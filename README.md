# CheapRent

CheapRent is a US rental property search product foundation built with Astro, React, TypeScript, Tailwind CSS, Cloudflare Workers, and Supabase. Search UI is a starting point only; there are no sample listings or fabricated backend responses.

## Requirements

- Node.js 22.22 or newer
- npm 10.8 or newer

## Getting started

```sh
npm install
cp .env.example .env
npm run dev
```

Supabase is optional until the project is connected. Set `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_PUBLISHABLE_KEY` together in `.env` and `.dev.vars` (copy `.dev.vars.example`). These are public client credentials; never use a secret/service role key in a `PUBLIC_` variable. The Supabase browser and request-scoped server clients use cookie-based auth. Database migrations and RLS model are documented in `supabase/README.md`. No payment or guest usage writer is configured until a trusted server integration is implemented.

Rental searches are served by the server-only RentCast integration at `GET /api/rentals`. Configure `RENTCAST_API_KEY` as a Cloudflare Worker secret with `npx wrangler secret put RENTCAST_API_KEY`; do not add it to `.env`, `.dev.vars`, or a `PUBLIC_*` variable. Wrangler's `RENTAL_SEARCH_CACHE` KV binding is configured for automatic namespace provisioning at deploy. See [RENTCAST.md](RENTCAST.md) for query, cache, response, and logging behavior.

## Commands

| Command            | Purpose                                                      |
| ------------------ | ------------------------------------------------------------ |
| `npm run dev`      | Start Astro's local Cloudflare Workers development runtime   |
| `npm run check`    | Run Astro/TypeScript checks, ESLint, and Prettier validation |
| `npm run test`     | Run Vitest unit tests                                        |
| `npm run test:e2e` | Run Playwright browser tests                                 |
| `npm run build`    | Build the Cloudflare Worker and assets                       |
| `npm run preview`  | Preview the production build locally                         |
| `npm run cf:types` | Generate Cloudflare binding types from Wrangler config       |

Install a browser for Playwright once with `npx playwright install chromium`.

## Structure

```text
src/
  components/     Shared Astro and React UI
  layouts/        Main and account page shells
  lib/supabase/   Supabase client construction
supabase/
  migrations/     Versioned Postgres schema and RLS
  tests/database/ pgTAP database security tests
  pages/          Astro routes
  styles/         Global Tailwind entry point
  env.ts          Runtime-validated public environment
e2e/              Playwright browser tests
```

The account shell is ready for account pages without choosing an authentication flow. Supabase client creation fails clearly until its public configuration is supplied. Do not create rental listing fixtures in production code: connect a verified data provider and database schema before showing listing results.

## Deployment

The Cloudflare adapter builds an on-demand Worker. Configure the production Worker variables/secrets in Cloudflare, then build and deploy with Wrangler:

```sh
npm run build
npx wrangler deploy
```

`wrangler.jsonc` uses the Astro Cloudflare adapter entrypoint and binds built assets through `ASSETS`.
