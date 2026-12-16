# HireForIt Architecture

Status: Milestone 0 draft. Describes the planned V1 design; updated to match reality as each milestone lands.

## 1. In plain words

HireForIt is one Next.js application (a "modular monolith"). The same codebase renders pages and runs the server logic. Data and logins live in **Supabase** (a hosted PostgreSQL database with built-in auth) on its free plan. Images live in **Cloudflare R2** (free 10 GB, no download fees), because Supabase's free plan only has 1 GB of storage and 5 GB of downloads a month. The app is hosted on **Cloudflare Workers** using the **OpenNext** adapter. Code lives in GitHub, and GitHub Actions checks and deploys it.

```mermaid
flowchart LR
  U["Browser: phone / desktop"] -->|HTTPS| CF["Cloudflare Workers<br/>Next.js app via OpenNext"]
  CF -->|"Auth, SQL with RLS"| SB[("Supabase<br/>Postgres + Auth + Storage")]
  U -->|"Images (free egress)"| ST["Cloudflare R2<br/>public image derivatives"]
  CF -->|"Signed uploads"| ST
  GH -->|"Nightly pg_dump backup"| BK["Private R2 backup bucket"]
  CF -->|Google OAuth| G[Google]
  SB -->|Login emails| SMTP["Email provider<br/>(custom SMTP)"]
  GH[GitHub repo] -->|"Actions: lint, test, build, deploy"| CF
```

## 2. Stack and pinned versions

Versions checked on 5 Dec 2026; exact pins are set in Milestone 1 and recorded in `package.json`.

| Area | Choice | Version line |
|---|---|---|
| Framework | Next.js (App Router), React | Next 16.5.x, React 19.x |
| Language | TypeScript strict | 5.x (see risk R4) |
| Styling | Tailwind CSS v4 + CSS variables, shadcn/ui, Lucide | Tailwind 4.3.x |
| Data | Supabase Free (Postgres, Auth, RLS), `@supabase/ssr` | supabase-js 2.x, ssr 0.12.x |
| Forms | React Hook Form + Zod | RHF 7.x, Zod 4.x |
| Tests | Vitest, React Testing Library, Playwright, pgTAP for RLS | Vitest 5.x, Playwright 1.65.x |
| Hosting | Cloudflare Workers + `@opennextjs/cloudflare` | 1.20.x (supports Next ≥16.4.5) |
| Images | Supabase Storage, public bucket `media` (founder decision, 16 Dec 2026; R2 still possible with `MEDIA_DRIVER=r2`) | — |
| CI/CD | GitHub Actions (Linux runners) | — |

## 3. Code layout

Follows the brief's target structure. Folders are created only when they get real code.

```
app/
  (public)/      home, explore, search, categories, creator/[slug], service/[id]
  (auth)/        login, auth/callback, onboarding
  (customer)/    saved, account, experiences
  studio/        creator dashboard (side nav)
  admin/         admin dashboard (side nav)
  api/           only for things that must be HTTP endpoints (auth callback, image upload signing)
components/      ui (design system), layout, navigation, forms, media, shared
features/<name>/ one folder per module: queries.ts (reads), actions.ts (server actions),
                 schema.ts (Zod), components/, tests
lib/             supabase clients, auth helpers, env validation, security (rate limit, headers)
supabase/        migrations/, seed.sql, tests/ (pgTAP RLS tests)
tests/           e2e (Playwright)
docs/            this documentation
```

**Layer rules**
- Pages are thin: they call `features/*/queries.ts` and render components.
- All writes go through **server actions** in `features/*/actions.ts`. Each action: validate input with Zod → get the verified user from Supabase on the server → check permission → write → return a typed result.
- Components never import Supabase directly.
- The Supabase **service-role key** is used only in a tiny `lib/supabase/admin.ts` for admin and background jobs, never in client code, and its use is audited.

## 4. Rendering and data flow

- Public pages (home, search, profile, service, explore) are **server-rendered** for speed and SEO, with short caching where safe.
- Interactive pieces (save button, masonry infinite scroll, forms, dialogs) are small client components.
- Explore and search use **cursor pagination** (`created_at, id` cursor) so pages never repeat items.
- Analytics events (profile view, call click, WhatsApp click) are recorded by a server action with basic de-duplication and rate limits.

## 5. Authentication

Built in Milestone 2.

- **Methods:** Google OAuth, and email with a 6-digit code (the email also carries a one-tap link). No passwords. Code: `features/auth`.
- **Flow:** `/login?next=…` → Google (`/auth/callback` exchanges the code) or email code (server action `verifyEmailCode`) → `pathAfterSignIn` sends first-timers to `/onboarding?next=…`, everyone else to `next`.
- **Return to action:** `ProtectedAction` wraps any button that needs an account. Visitors get the sign-in dialog; the return URL is the current page plus `?intent=…` so a page can finish the action (used from Milestone 4 for save and contact).
- **Session:** secure HTTP-only cookies via `@supabase/ssr`, refreshed on every request in `middleware.ts`. Server code verifies with `supabase.auth.getUser()` (`lib/auth/session.ts`).
- **Guards:** `lib/auth/guards.ts` — `requireAccount`, `requireOnboardedAccount`, `requireCreator` (Studio), `requireAdmin` (Admin returns 404 to everyone else), `getActiveAccount` (server actions).
- **Roles** come only from the database: `profiles.is_admin`, `profiles.status`, and whether a `creator_profiles` row exists. One account can be both customer and creator.
- **Rate limits:** `lib/security/rate-limit.ts` (email sends per address and per IP, code checks, creator sign-ups) backed by a Postgres function only the service role can call.
- Phone OTP can be added later as another method in `features/auth` without touching other features.

## 6. Images

- Stored in **Supabase Storage** (founder decision, 16 Dec 2026, replacing Cloudflare R2 when the site moved to Vercel): public bucket `media`, created by migration `20261216300000_media_bucket.sql` (4 MB limit, WebP and JPEG only). Keys are random and grouped by kind and creator: `avatars/`, `portfolio/`, `services/` (`experiences/` in Milestone 6), e.g. `portfolio/<creatorId>/<uuid>-d.webp` (display) and `-t.webp` (thumbnail).
- **Upload flow (built in Milestone 3):** the browser resizes the photo (`lib/media/resize.ts`: display ≤1600 px, thumbnail ≤600 px; avatars cropped square ≤512 px) and re-encodes it to WebP (JPEG on Safari, which can't encode WebP). Re-encoding drops EXIF, including GPS location. The two files are posted to a server action, which checks the account and ownership and applies a rate limit (60 uploads an hour). It then reads the real format and pixel size from the bytes (`lib/media/image-info.ts`; only WebP/JPEG, size caps 3 MB and 512 KB) and writes both files to the bucket with the service role. Only then is the database row inserted; if that fails, the files are deleted.
- Nobody can write to the bucket through the API: there are no storage write policies, so only the server's service role (`lib/media/store.ts`, via `lib/supabase/admin.ts`) adds or removes files, after its own checks. All ownership checks happen in the server action, and the database row (protected by RLS) is the source of truth.
- **Serving:** in production, images load straight from the public bucket address when `NEXT_PUBLIC_MEDIA_BASE_URL` is set to `https://<project ref>.supabase.co/storage/v1/object/public/media`. If it isn't set, `/media/...` redirects there (308, cached a year). Locally there is no bucket; files go to `.media/` and the app serves them at `/media/...` (`lib/media/store.ts`). Browser tests set `MEDIA_DRIVER=filesystem`.
- When a creator removes a photo, its files are deleted from storage; the row is soft-deleted for moderation history.
- Phone and WhatsApp numbers are never put in page HTML; a server action hands out the `tel:` / `wa.me` link to signed-in people (logging of these contact intents arrives in Milestone 4).

## 7. Sitemap

```
/                         Home
/explore                  Masonry feed
/explore/[itemId]         Image detail (modal over feed, full page on direct visit)
/search?q=&category=&city=&min=&max=
/categories               All categories
/categories/[slug]        Category landing (SEO)
/creator/[slug]           Public creator profile
/creator/[slug]/services/[serviceSlug]  Service detail
/creator/[slug]/services/[serviceSlug]/plan  Package planner (D4)
/plans                    My plans
/plans/[id]               Plan summary (share on WhatsApp, call, copy)
/login                    Sign in (email, Google)
/onboarding               Customer onboarding (name, interests, city)
/onboarding/creator       Creator onboarding wizard
/saved                    Saved creators
/experiences/new          Share an experience
/experiences/[id]         Experience detail (author: add photos, edit, delete)
/experiences/[id]/edit    Edit your experience
/notifications            In-app notifications
/account                  Account, my experiences, sign out, delete account
/studio                   Overview
/studio/profile | portfolio | services | experiences | notifications | analytics | settings
/admin                    Overview / stats
/admin/reports | content | users | categories | audit   (creators are managed from users; categories page also edits cities)
/sitemap.xml  /robots.txt
```

## 8. Environments

| Env | App | Database |
|---|---|---|
| Local | `next dev` on your PC | Supabase local (Docker) or a free "dev" Supabase project |
| Preview | Cloudflare preview URL per branch | dev Supabase project |
| Production | Cloudflare Workers on the free `hireforit.<account>.workers.dev` address until a domain is bought | prod Supabase project (free plan) |

The free plan allows 2 active Supabase projects: one for dev, one for production. Local development can also use Supabase's local Docker setup.

Windows note: OpenNext does not fully support building on Windows, so local development uses `next dev` (works on Windows) and the Cloudflare build/deploy runs in GitHub Actions on Linux. WSL is an option if you want to test the Cloudflare build locally.

## 9. Implementation decisions (Milestone 1)

| Decision | Why |
|---|---|
| `middleware.ts` (Edge runtime) instead of Next.js 16 `proxy.ts` | `proxy.ts` always runs on Node.js, which OpenNext on Cloudflare supports only experimentally. Next.js recommends keeping `middleware` when relying on Edge. The build prints a deprecation notice; this is expected. Revisit when OpenNext marks Node proxy stable. |
| `cacheComponents` off | OpenNext warns that Cache Components are not fully supported on Cloudflare yet. Pages use classic static/dynamic rendering. |
| `images.unoptimized: true` | The Next.js image optimiser would need Cloudflare Images (paid). Images are pre-resized on upload instead. |
| UI components written in the shadcn/ui style on `radix-ui` | The shadcn registry wasn't reachable from the build environment. The result is the same: component source lives in `components/ui`, and `npx shadcn add` can still be used later. |
| TypeScript 5.9 | Next.js 16.5 scaffolds with TypeScript 5; TypeScript 7 is not adopted yet (risk R4). |
| Node.js 22 LTS | Matches CI and the Cloudflare build. |

Measured: Cloudflare worker bundle is about 1.2 MiB compressed (free limit 3 MiB).

## 10. Git workflow (founder decision D2)

1. All work happens in the **local project** on feature branches with small, clear commits.
2. At the end of a milestone (or any change you want saved), I show you what changed.
3. Only after your approval is it pushed to GitHub and merged into `main` through a pull request with checks.
4. `main` on GitHub always holds the approved, deployable version.
