# HireForIt

A responsive web app for discovering independent creators in India (photographers, makeup artists, mehndi artists and more), seeing their work and starting prices, and contacting them by phone or WhatsApp.

**Status:** Milestone 2 (sign-in and accounts) built, awaiting founder review. See [docs/ROADMAP.md](docs/ROADMAP.md).

## Run it on your computer

You need **Node.js 22 LTS** (https://nodejs.org) and **Git** (https://git-scm.com). On Windows, use the default installers.

```bash
npm install                 # install dependencies (first time, a few minutes)
copy .env.example .env.local  # Windows (macOS/Linux: cp .env.example .env.local)
npm run dev                 # start the app at http://localhost:3000
```

To sign in you need Supabase: either your free hosted project (see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) section 3) or the local one (`npm run db:start`, needs Docker Desktop). Without it, public pages still work. Open `http://localhost:3000/design-system` to see every design component.

## Everyday commands

| Command                         | What it does                                                                                            |
| ------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `npm run dev`                   | Start the app for development                                                                           |
| `npm run check`                 | Typecheck, lint, format check and unit tests (run before every commit)                                  |
| `npm test`                      | Unit tests only                                                                                         |
| `npm run test:e2e`              | End-to-end browser tests (run `npm run build` first; first time also `npx playwright install chromium`) |
| `npm run build`                 | Production build                                                                                        |
| `npm run format`                | Auto-format all files                                                                                   |
| `npm run db:start` / `db:reset` | Local Supabase (needs Docker Desktop), apply migrations and seed                                        |
| `npm run db:new <name>`         | Create a new database migration                                                                         |
| `npm run db:seed-media`         | Copy demo creator images into `.media/` (after `db:reset`)                                              |
| `npm run cf:build`              | Build for Cloudflare (runs in CI; on Windows use WSL)                                                   |

## Project layout

```
app/           pages and layouts (public, studio, admin)
components/    ui (design system), navigation, layout, shared
lib/           supabase clients, auth, config (env validation), formatting
supabase/      config, migrations, seed, RLS tests
tests/         unit (Vitest) and e2e (Playwright)
docs/          product, architecture, database, security, design, roadmap, deployment
```

## Documentation

[PRD](docs/PRD.md) · [Architecture](docs/ARCHITECTURE.md) · [Database](docs/DATABASE.md) · [Security](docs/SECURITY.md) · [Design system](docs/DESIGN_SYSTEM.md) · [Roadmap](docs/ROADMAP.md) · [Deployment](docs/DEPLOYMENT.md) · [Contributing](docs/CONTRIBUTING.md) · [Changelog](docs/CHANGELOG.md)
