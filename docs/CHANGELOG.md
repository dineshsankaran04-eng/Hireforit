# Changelog

## Milestone 2 — Authentication and user management (approved 7 Dec 2026)

- Sign in with Google, or email with a 6-digit code / one-tap link (branded email template). No passwords.
- Login page, sign-in dialog for protected actions (`ProtectedAction`), header account menu, sign-out.
- Return to the original page after sign-in; first-timers do a short onboarding (name, interests, city).
- "Become a creator": creates a draft creator profile with a unique address; reserved addresses blocked.
- Studio requires a creator profile; Admin returns 404 to non-admins; suspended accounts are blocked.
- Database: cities, categories (launch lists), profiles, interests, creator profiles (core), reserved slugs, rate limits — all with RLS.
- Rate limiting for sign-in emails, code checks and creator sign-ups.
- Tests: 24 RLS checks (pgTAP), 38 unit tests, 30 browser tests (mobile + desktop) incl. full email-code sign-in. CI runs Supabase locally for these.
- Removed: password sign-in from the plan (email codes are simpler and safer).
- Hosted setup (6–7 Dec): Supabase project `hireforit-dev` in Mumbai; Google sign-in (Google Cloud project `hireforit`, testing mode). Until a custom SMTP service is added, Supabase sends its default "Log In" link email.
- Fixes found on the hosted project: explicit table grants (new Supabase projects no longer grant API roles by default); signed-in visitors on /login are sent to onboarding if unfinished; a sign-in code landing on the home page is routed through /auth/callback; sign-out works from the header menu (the dropdown used to cancel the form); a blank service-role key no longer crashes the app; the header reads the session locally.
- `npm run env:setup` (Windows): prompts for Supabase keys in a dialog and writes `.env.local` without showing them.

## Milestone 1 — Application foundation (5 Dec 2026, awaiting approval)

- Next.js 16.5 (App Router, React 19.3, TypeScript 5.9 strict) with Tailwind CSS 4.3, ESLint, Prettier.
- Design tokens in `app/globals.css`; Plus Jakarta Sans self-hosted; 15 UI components; `/design-system` preview page.
- Responsive shell: top navigation (desktop), bottom navigation (mobile/tablet), Studio and Admin side navigation.
- Supabase browser, server, admin (service-role) clients and session-refresh middleware; environment validation with Zod.
- Supabase local project config and baseline migration (`set_updated_at`, search extensions).
- Security headers; robots.txt; friendly 404 and error pages.
- Tests: 16 unit tests (Vitest + Testing Library), 14 end-to-end checks (Playwright, mobile + desktop).
- Cloudflare: OpenNext build and Wrangler config (R2 page cache); GitHub Actions CI.
- Decisions: Edge `middleware.ts`, Cache Components off, unoptimised images (see ARCHITECTURE.md section 9).

## Milestone 0 — Discovery and planning (5 Dec 2026, awaiting approval)

- Added PRD, architecture, database, security, design system, roadmap and future roadmap documents.
- Extracted design tokens from the Figma reference (`design/tokens.css`).
- Decision D1: V1 login is email + Google; phone OTP deferred.
- Decision D2: local-first workflow; GitHub receives only founder-approved changes.
- Decision D4: package planner moved into V1 (PRD module 9, `package_options`, `saved_plans`).
- Decisions D5–D7: Plus Jakarta Sans; fixed city list; experiences publish immediately and auto-hide after 3 reports.
- Decision D8: zero-spend stack. Supabase Free for data and auth, Cloudflare R2 for images and backups, Workers free tier, no domain yet.
