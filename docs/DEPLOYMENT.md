# Deployment and Operations

Status: Milestone 8. The site is live on Vercel with Supabase (hireforit-dev). Everything here uses free plans (decision D8).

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
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` locally; `https://hireforit.vercel.app` in production | No |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase dashboard → Project Settings → API → Project URL | No |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Same page → anon / publishable key | No (protected by RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | Same page → service_role / secret key | **Yes**: server only, never commit |
| `NEXT_PUBLIC_MEDIA_BASE_URL` | Public address of the image bucket (section 3) | No |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Address for privacy and terms questions (optional) | No |

The app refuses to start with a clear message if a required value is missing or malformed (`lib/config/env.ts`).

## 3. Supabase (Milestones 2–3)

### Create the project (founder)
1. Sign up at supabase.com (GitHub sign-in is easiest). Create project `hireforit-dev`, region **Mumbai (ap-south-1)**. Save the database password in a password manager.
2. Project Settings → API: copy **Project URL** and **anon / publishable key** into `.env.local`. Copy the **service_role / secret key** into `.env.local` only (never share it in chat or commit it).

### Apply the database
`npx supabase login` → `npx supabase link --project-ref <ref>` → `npm run db:push`. This creates all tables, rules, cities and categories.

### Authentication settings (dashboard → Authentication)
- **URL configuration:** Site URL `https://hireforit.vercel.app` (`http://localhost:3000` for a local-only project). Redirect URLs: `http://localhost:3000/auth/callback` (and the production `/auth/callback`).
- **Emails → Templates:** for both "Magic link" and "Confirm signup", subject `Your HireForIt sign-in code` and paste `supabase/templates/sign-in.html`. This puts the 6-digit code in the email.
- **Providers → Google:** see below.
- **SMTP:** the built-in sender only reaches your own team's addresses, about 2 emails an hour. Fine for testing with your own email. Before inviting anyone else, add a free SMTP provider (e.g. Brevo) under Authentication → Emails → SMTP settings.

### Google sign-in (founder, free)
1. console.cloud.google.com → create a project "HireForIt".
2. APIs & Services → OAuth consent screen: External, app name HireForIt, your email as support contact. Scopes: email, profile, openid.
3. Credentials → Create credentials → OAuth client ID → Web application. Authorised redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`.
4. Paste the Client ID and Client secret into Supabase → Authentication → Providers → Google, and enable it.

### Make yourself admin
After signing in once, run in Supabase → SQL editor:
`update public.profiles set is_admin = true where id = (select id from auth.users where email = 'YOUR_EMAIL');`

### Local database (optional, developers)
Needs Docker Desktop. `npm run db:start` runs Supabase locally with a test mail inbox at http://127.0.0.1:54324 (sign-in codes appear there). Browser tests for sign-in use it.
`npm run db:reset` loads 12 demo creators (`supabase/seed.sql`); run `npm run db:seed-media` once to copy their placeholder images into `.media/`. Demo sign-ins: `creator1@demo.test` … `creator12@demo.test`, `customer1@demo.test` …, `admin@demo.test` (codes arrive in the local inbox).

### Images in development
Uploads in `npm run dev` are stored in the `.media/` folder in the project and served at `/media/…`. Nothing needs setting up.

### Images in production (Supabase Storage)
1. Apply `supabase/migrations/20261216300000_media_bucket.sql` in the SQL editor. It creates the public bucket `media`.
2. In the project folder, run `npm run media:upload`. It copies the demo images and anything in `.media/` to the bucket of the project in `.env.local`, skipping files already there.
3. Optional, and faster: set `NEXT_PUBLIC_MEDIA_BASE_URL=https://<project ref>.supabase.co/storage/v1/object/public/media` on the host (Vercel) and redeploy. Without it, image addresses go through `/media/…`, which redirects to the bucket.
Free plan: 1 GB of files and 5 GB of downloads a month. Images are resized before upload (a portfolio photo is about 150–400 KB).

## 4. Migrations workflow

1. `npm run db:new add_creator_profiles` creates `supabase/migrations/<timestamp>_add_creator_profiles.sql`.
2. Write SQL; every new table must `enable row level security` and define policies.
3. `npm run db:reset` applies all migrations and the seed locally.
4. Add RLS tests in `supabase/tests/`.
5. After founder approval and merge, `npm run db:push` applies to the linked project.
Migrations are never edited after they reach production; write a new one instead.

## 5. Hosting on Vercel (live since 16 Dec 2026)

The site runs on Vercel's free Hobby plan at https://hireforit.vercel.app. Vercel builds and deploys `main` automatically after every merge, so nothing reaches the live site without the founder's approval (D2).

1. Vercel project linked to the GitHub repository; production branch `main`.
2. Environment variables (Production): `NEXT_PUBLIC_SITE_URL=https://hireforit.vercel.app`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (secret), `NEXT_PUBLIC_MEDIA_BASE_URL=https://<project ref>.supabase.co/storage/v1/object/public/media`, and optionally `NEXT_PUBLIC_CONTACT_EMAIL` (shown on the privacy and terms pages). Changing a `NEXT_PUBLIC_` value needs a redeploy.
3. Supabase → Authentication → URL configuration: Site URL `https://hireforit.vercel.app`, and add `https://hireforit.vercel.app/auth/callback` to the redirect URLs (keep `http://localhost:3000/auth/callback` for local previews). Google sign-in uses the same Supabase callback, so it needs no change.
4. Images: section 3, "Images in production".
5. A custom domain can be added in Vercel later (free with Vercel; the domain itself costs money, see `docs/FUTURE_ROADMAP.md`). Update the three URLs above when it is.

The Cloudflare set-up (OpenNext, `wrangler.jsonc`, `npm run cf:build`) is kept so the site can move back to Cloudflare Workers; set `MEDIA_DRIVER=r2` there to use an R2 bucket for images.

### Backups

`.github/workflows/backup.yml` runs every night at 02:00 India time (and on demand from the Actions tab):

1. `scripts/backup/backup.sh` dumps the roles, schema and data (accounts and app tables) of the hosted database, records row counts and encrypts everything with AES-256 using `BACKUP_PASSPHRASE`.
2. The encrypted file is kept as a workflow artifact for 30 days. The repository is public, so it must stay encrypted.
3. `scripts/backup/restore-check.sh` restores it into a fresh, empty database and fails the run if any row count differs. A failed run emails the repository owner.

Set-up (founder, once): in GitHub → repository Settings → Secrets and variables → Actions, add:
- `SUPABASE_DB_URL`: Supabase → Connect → **Session pooler** connection string, with the database password filled in. GitHub's servers can't reach the direct connection.
- `BACKUP_PASSPHRASE`: a long random passphrase. Keep a copy in your password manager: without it the backups can't be opened.

The nightly connection also counts as activity, so the free Supabase project doesn't pause.

To restore after data loss: download the artifact, decrypt it with `gpg --decrypt <file> | tar -xzf -`, then run `roles.sql`, `schema.sql` and (after `set session_replication_role = replica`) `data.sql` against an empty Supabase project with psql, re-run `supabase/migrations/20261216300000_media_bucket.sql` and point the app at it. Images aren't in the database backup; they stay in the storage bucket.

## 6. Rollback

In Vercel → Deployments, "Promote to Production" on an earlier deployment returns the site to it immediately. Database changes are rolled back by a new migration that reverses them; restore from the nightly backup only for data loss.

## 7. Git and GitHub (decision D2)

Work happens locally on feature branches. Nothing is pushed to `github.com/dineshsankaran04-eng/Hireforit` until the founder approves; `main` holds only approved work, merged through pull requests with CI passing.
