# HireForIt Security Model

Status: Milestone 2. Authentication, roles and their database rules are built and tested (24 RLS checks, 18 browser tests for sign-in and roles). Other sections describe planned work.

## 1. Principles

1. **The database is the last line of defence.** Row Level Security (RLS) enforces who can read or write each row, even if app code has a bug.
2. **The server decides, never the browser.** Every write runs in a server action that re-checks the signed-in user and their permissions. Roles from the client are ignored.
3. **Least privilege.** The public "anon" key can only do what RLS allows. The service-role key (full access) lives only on the server, in one file, used only for admin jobs.
4. **Validate everything.** All input passes a Zod schema on the server, even if the form already checked it.

## 2. Authentication

- Supabase Auth: Google OAuth, and email with a 6-digit code or one-tap link. No passwords are stored.
- Sessions in HTTP-only, `Secure`, `SameSite=Lax` cookies managed by `@supabase/ssr`; refreshed on each request in middleware.
- Server code always calls `supabase.auth.getUser()` (verified against Supabase), never trusts a decoded cookie alone.
- **Login emails need a custom SMTP provider** in production. Supabase's built-in sender only reaches team members and is capped at about 2 emails per hour.
- Rate limits: Supabase Auth built-in limits plus app-level limits: 5 code emails per address per 15 minutes, 60 per IP per hour (mobile carriers share IPs), 10 code checks per address per 15 minutes, 5 creator sign-ups per account per day.
- Sign-in errors never reveal whether an account exists.
- Return addresses after sign-in are restricted to this site (`safeNextPath`), so login links can't redirect people elsewhere.
- No passwords, tokens or magic links are ever logged.
- Logout clears the session on server and client.
- Google OAuth redirect URLs restricted to the app's own domains.

## 3. Authorization

| Check | Where |
|---|---|
| Signed in and not suspended | `requireUser()` helper in every server action + RLS `is_active_user()` |
| Owns the creator profile / post | Server action + RLS ownership policy |
| Admin | `requireAdmin()` + RLS `is_admin()`; `/admin` routes also checked in layout |
| Creator cannot edit experiences tagging them | RLS: only `author_id` can update |

One shared helper per check, so authorization logic is never copied inconsistently.

## 4. Threats and mitigations

| Threat | Mitigation |
|---|---|
| Someone edits another person's data | RLS ownership policies, tested per identity |
| Self-promotion to admin | `is_admin` not writable by users; only manual SQL; audit log |
| Fake creator impersonation | Unique slugs, reporting, admin suspension, reserved slugs list (admin, studio, brand names) |
| Spam experiences / reviews | Login required, per-user rate limits (e.g. 5 posts/day), consent required, report button, auto-hide after N reports |
| Unauthorised image upload or deletion in storage | Only the server issues short-lived signed upload URLs for random keys after checking ownership; deletes go through server actions; R2 API keys never reach the browser |
| Tampered plan price | The estimate is computed by a database trigger (`saved_plans_prepare`) from the live package and option prices; the API role cannot even write the price column |
| Malicious uploads (scripts disguised as images) | Check magic bytes, allow only JPEG/PNG/WebP/HEIC, max 10 MB, re-encode to WebP, random filenames, strip EXIF (removes GPS location) |
| XSS | React escaping by default; no `dangerouslySetInnerHTML` on user content; strict Content-Security-Policy |
| CSRF | Server actions use Next.js origin checks; cookies `SameSite=Lax`; API routes check `Origin` |
| Clickjacking | `frame-ancestors 'none'` |
| Data scraping of phone numbers | Phone and WhatsApp columns are not readable through the public API (column grants). Numbers are revealed only to signed-in, active users through `reveal_creator_contact` / `share_plan`, rate-limited (30 an hour) and logged in `contact_events`. Pages only see `has_contact_phone` / `has_whatsapp` |
| Leaking info in errors | Generic messages to users; details only in server logs without personal data |
| Secrets in Git | `.env*` ignored, `.env.example` only, secret scanning in GitHub, env validated at start-up |
| Enumeration of private profiles | Customer profiles never public; public view exposes only name + avatar on published experiences |

## 5. HTTP headers

`Strict-Transport-Security`, `Content-Security-Policy` (built in `next.config.ts`: resources from this site, Supabase and the image bucket only; inline scripts still allowed until a nonce policy is decided at launch), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera/mic/geolocation off), `frame-ancestors 'none'`.

## 6. Rate limiting

Implemented in the app with a small Postgres-backed counter (free) for: login requests, contact reveals (30/hour), saves (120/hour), plans (60/hour), uploads (60/hour), Studio writes; experiences (5/day), experience edits (60/hour), reports (20/day), admin actions (600/hour) and profile views (600/hour per IP, on top of one counted view per viewer per day). Cloudflare's free WAF rules can be added at launch for extra protection.

## 7. Privacy

- Collect only what the product needs. Customer phone numbers are not collected in V1.
- EXIF metadata stripped from all uploads.
- Users can delete their account from `/account` (type DELETE to confirm): the account, profile, creator profile, plans, saves, experiences, notifications and their image files are removed, and their reports are kept without their id. Creators can delete just their creator profile from Studio Settings.
- Profile views store only a keyed hash that changes every day, never an IP address or account id.
- A privacy policy and terms page are required before launch (Milestone 8). They need the founder's review and ideally legal advice under India's DPDP Act 2023.

## 8. Admin and audit

Admins change other people's data only through the `admin_*` database functions. Each checks `is_admin()` again, and the change and its `admin_audit_logs` row (before/after values and an optional note) are written in the same transaction, so no action happens without its log entry. Nobody can insert, edit or delete log rows through the API, and a trigger refuses edits and deletes for everyone. Admins can't suspend themselves or other admins, and admin accounts can't be deleted from the app. The admin area returns 404 to everyone else, and every admin page and action checks again on the server.

Since Milestone 8 there are no direct admin write policies on categories, cities, profiles, creator profiles or portfolio images, so every admin change goes through an audited function (migration `20261218100000_admin_writes_audited_only.sql`). Only `reserved_slugs` keeps an admin policy; it is managed in SQL, not in the app.

## 9. Secret management

| Secret | Lives in |
|---|---|
| Supabase URL, anon key | Public env vars (safe by design with RLS) |
| Supabase service-role key | Vercel environment variable (Production) and `.env.local` on the founder's PC only |
| Google OAuth client secret | Supabase dashboard |
| SMTP credentials | Supabase dashboard |
| Database backup connection string (`SUPABASE_DB_URL`) | GitHub Actions secret only |
| Backup passphrase (`BACKUP_PASSPHRASE`) | GitHub Actions secret and the founder's password manager |

The GitHub repository is public: secrets never go in the code, and backups are kept only in encrypted form.
