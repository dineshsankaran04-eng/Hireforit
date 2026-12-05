# Deployment and Operations

Status: Milestone 1. Local setup is complete; Supabase connection is Milestone 2, Cloudflare deployment is Milestone 8. Everything here uses free plans (decision D8).

## 1. Local setup (Windows)

1. Install **Node.js 22 LTS** and **Git for Windows**.
2. Open the project folder in a terminal (PowerShell or VS Code terminal).
3. `npm install`
4. `copy .env.example .env.local`
5. `npm run dev` and open http://localhost:3000

Optional for local database work: **Docker Desktop**, then `npm run db:start`.
Optional for testing the Cloudflare build: **WSL** (Ubuntu), because OpenNext's build isn't fully supported on Windows. CI does this for you on every push.

## 2. Environment variables

| Variable | Where it comes from | Secret? |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` locally; the workers.dev URL in production | No |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase dashboard → Project Settings → API → Project URL | No |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Same page → anon / publishable key | No (protected by RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | Same page → service_role / secret key | **Yes**: server only, never commit |

The app refuses to start with a clear message if a required value is missing or malformed (`lib/config/env.ts`).

## 3. Supabase (Milestone 2)

1. Create a free account at supabase.com and two projects: `hireforit-dev` and `hireforit-prod` (region: Mumbai, `ap-south-1`).
2. Copy the URL and keys into `.env.local` (dev project).
3. Link and push migrations: `npx supabase login`, `npx supabase link --project-ref <ref>`, `npm run db:push`.
4. Auth settings: enable Email and Google providers, set Site URL and redirect URLs (`<site>/auth/callback`), and configure custom SMTP (e.g. Brevo free) before inviting real users.

## 4. Migrations workflow

1. `npm run db:new add_creator_profiles` creates `supabase/migrations/<timestamp>_add_creator_profiles.sql`.
2. Write SQL; every new table must `enable row level security` and define policies.
3. `npm run db:reset` applies all migrations and the seed locally.
4. Add RLS tests in `supabase/tests/`.
5. After founder approval and merge, `npm run db:push` applies to the linked project.
Migrations are never edited after they reach production; write a new one instead.

## 5. Cloudflare (Milestone 8)

1. Free Cloudflare account; `npx wrangler login`.
2. `npx wrangler r2 bucket create hireforit-opennext-cache` (and `hireforit-media` in Milestone 3).
3. Add secrets: `npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY`.
4. `npm run cf:deploy` (from WSL or CI). The site appears at `https://hireforit.<account>.workers.dev`.
5. A GitHub Actions deploy job, nightly database backup and keep-alive ping are added in Milestone 8.

## 6. Rollback

Cloudflare keeps previous versions: `npx wrangler rollback` returns to the last deployment. Database changes are rolled back by a new migration that reverses them; restore from the nightly backup only for data loss.

## 7. Git and GitHub (decision D2)

Work happens locally on feature branches. Nothing is pushed to `github.com/dineshsankaran04-eng/Hireforit` until the founder approves; `main` holds only approved work, merged through pull requests with CI passing.
