# Changelog

## Unclaimed listings (20 Dec 2026, awaiting approval)

- Creators can be listed from public business information before they join: name, categories, area, listed starting price and a link to their own page. No copied photos or phone numbers. Marked "Unclaimed", not indexed, ranked after members.
- "Claim this page" (signed in) and "Ask us to remove it" (no account needed) requests; admin functions to approve a claim or remove a listing, both audited.
- 34 Chennai listings in `supabase/listings/2026-12-20-chennai-unclaimed.sql`, each checked against its public page on 20 Dec 2026. See `docs/LISTINGS.md`.
- Tests: 16 new pgTAP checks (233 total pass).

## Design pass: mobile first (19 Dec 2026, approved 20 Dec, merged)

- Press feedback, animated sheets and dialogs, an auto-hiding header on phones and a pill on the current tab.
- Home rows become sideways rails on phones; results become compact rows; active filters show as removable chips.
- Creator profile: a sticky WhatsApp/Call bar and a full-screen portfolio viewer you can swipe through.
- Package planner: a floating running estimate. Search: a loading skeleton. Photos ease in as they load.
- DESIGN.md gains Motion and Phone patterns sections. Review: docs/reviews/2026-12-19-design-pass.md.

## Milestone 8 — Launch readiness (16 Dec 2026, approved 19 Dec, merged)

- Privacy policy (`/privacy`) and terms of use (`/terms`), linked from the footer and the sign-in panel. Drafts for the founder's review; the contact address comes from `NEXT_PUBLIC_CONTACT_EMAIL`.
- Site icon (favicon, SVG and Apple touch icon).
- Admins change data only through the audited functions: the older direct admin write policies are removed (migration `20261218100000_admin_writes_audited_only.sql`).
- A confirmation appears after deleting your account or creator profile.
- Nightly encrypted database backups (GitHub Actions) with an automatic restore into a fresh database and a row-count check; kept 30 days. Needs two GitHub secrets.
- Deployment docs now describe Vercel, image storage, backups and rollback. Launch report: `docs/reviews/2026-12-16-milestone-8-launch.md`.

## Milestone 7 — Studio and Admin (16 Dec 2026, approved, merged)

- Studio Analytics (`/studio/analytics`): profile views, portfolio views, call and WhatsApp taps and plans shared for the last 7, 30 or 90 days; a daily views chart with a table view; all-time saves, experiences and average rating. Each person counts once a day and the creator's own visits don't count. The Studio overview shows 30-day views and contact taps.
- Studio Settings: profile address and "Delete creator profile". Account page: "Delete your account". Both are permanent and ask you to type DELETE; images are deleted too.
- Admin: Overview with site totals; Reports queue grouped by item with Hide, Remove, Restore, Remove photo, Suspend and "Keep, close reports", each with an optional note; Content (experiences by status); Users (search, suspend or restore an account or creator profile); Categories and cities (add, edit, switch off); Audit log. The people affected get a notification.
- Status colours are a little darker so small labels pass contrast checks (DESIGN.md).
- Database: migration `20261217100000_studio_admin.sql` (`analytics_events`, `admin_audit_logs`, `creator_stats`, `record_creator_view`, the `admin_*` functions, self-deletion functions).
- Tests: 56 new pgTAP checks, 7 unit tests, 5 browser journeys.

## Images in Supabase Storage (16 Dec 2026, approved, merged)

- Founder decision: images move from Cloudflare R2 to a public Supabase Storage bucket, `media`, because the site now runs on Vercel, where uploads failed. Keys and the upload rules stay the same; only the server's service role can write files.
- `/media/...` redirects to the bucket when `NEXT_PUBLIC_MEDIA_BASE_URL` isn't set. `npm run media:upload` copies demo and local images to the bucket.
- Database: migration `20261216300000_media_bucket.sql`. Tests: 5 pgTAP checks; the upload browser tests pass with images stored in Supabase Storage.

## Milestone 6 — Community experiences (15 Dec 2026, approved 16 Dec, merged)

- Customers share an experience about a creator from the creator's page ("Share your experience"): title, story, optional rating, service and city, and a consent box. It publishes right away with their first name and last initial, never labelled "verified". Authors add up to 6 photos, edit and delete it from its page (`/experiences/[id]`); "Your experiences" is on the account page.
- Creator pages show experiences and "4.8 · 12 experiences"; Studio has real Experiences and Notifications sections.
- Explore now mixes in customer photos, labelled "Customer experience", with a link to the experience.
- Reports: a Report button on experiences, their photos, portfolio images and creator profiles (sign-in required, one report per person per item, 20 a day). An experience reported by 3 different people is hidden until an admin reviews it (Milestone 7) and its author is told.
- Notifications: in-app only, at `/notifications` and in Studio. Creators hear when they are tagged; authors hear when an experience is hidden.
- Database: migration `20261216200000_community_experiences.sql` (`experiences`, `experience_photos`, `reports`, `notifications`, `report_content`, `explore_images`). Demo data adds 12 experiences with photos, and demo accounts can sign in locally again (their token columns were NULL).
- Tests: 37 new pgTAP checks, 6 unit tests, 2 browser journeys on phone and desktop.

## Milestone 5 — Explore (15 Dec 2026, approved, merged)

- `/explore`: Pinterest-style masonry of published portfolio images, newest first, with category filters. Columns are balanced from stored image sizes (2 on phones, 3 on tablets, 4 on desktop), so nothing jumps while more load.
- Infinite scroll with cursor pagination (`created_at`, `id`): pages never repeat. Without JavaScript, a "Show more" link opens the next page.
- Image detail at `/explore/[id]`: opens as a modal over the feed (closing keeps your place), or as a full page on a direct visit or refresh. Shows the content-type label ("Creator portfolio"), the creator with category and city, the published services the image appears in, "More from" the creator and "More like this" from the same categories.
- Home "Popular work" now opens the image detail. `/explore` is in the sitemap; image pages have their own title and preview image.
- Database: migration `20261216100000_explore.sql` adds `explore_feed`, `explore_item` and `explore_related` (security definer, published content only, no phone numbers). Customer experience images join the feed in Milestone 6.
- Tests: 14 new pgTAP checks, 6 unit tests, 3 browser journeys (phone and desktop).

## Skills setup and quality pass (15 Dec 2026, approved, merged)

- Project skills: Impeccable, owasp-security and Addy Osmani's web quality skills in `.claude/skills/`; Anthropic's frontend-design, security-guidance and pr-review-toolkit plugins enabled in `.claude/settings.json`. `PRODUCT.md` and `DESIGN.md` record the product and the existing design for them.
- Security (report: `docs/reviews/2026-12-15-security-audit.md`): image paths are locked to the owner's folder (a creator could previously delete another creator's photos through the database API); fuller Content-Security-Policy; planner calls count toward the contact limit; Studio actions check their inputs; database messages no longer reach people; email addresses are hashed in rate-limit records.
- Reliability: failed database reads show the error screen instead of empty lists.
- Design and accessibility: better text contrast on the purple hero and sign-in panel, darker form placeholders, correct heading order on results, fewer one-word last lines.
- Lighthouse (mobile): accessibility 100 on all main pages; performance 85–96. Report: `docs/reviews/2026-12-15-quality-pass.md`.
- Server key fix: the service role can now run the helper functions that profile and creator triggers call (hosted projects have no default grants, so its updates to profiles failed). Migration `20261215300000_service_role_function_grants.sql`, pgTAP `service_role_grants.test.sql`.
- Database: new migration `20261215200000_media_paths_owned.sql` (needs a Run in Supabase after Milestone 4's). 99 RLS checks, 57 unit tests, 44 browser tests pass.

## Milestone 4 — Customer discovery (15 Dec 2026, approved, merged)

- Home: search, categories, recommended for you (from interests), near you (your city), popular creators, featured services, popular work.
- Search `/search` and category pages `/category/{slug}`: words match name, category, specialty, city and service names (prefix match, accent-insensitive); filters for category, city, budget and specialty; sorting; page links; shareable URLs; falls back to any-word matches.
- Service pages `/creator/{slug}/services/{service}` with linked photos and the **package planner**: pick a package, duration and add-ons, event date, city and requirements; live estimate; Share plan on WhatsApp, Call creator, Copy plan. "Creator confirms the final price. No payment is collected on HireForIt. Contact does not confirm a booking."
- **My plans** `/plans`: saved plans with the estimate worked out by the database, share again, copy, delete.
- **Saved** creators: Save on a creator page (finishes by itself after sign-in), list in Saved. Account menu links to Saved and My plans.
- Contact taps (call, WhatsApp, plan shared) logged as contact intents; popularity from saves and contacts.
- Security: phone numbers can no longer be read through the public database API at all; only revealed one at a time to signed-in people.
- SEO: `sitemap.xml` (home, categories, creators, services), page titles and share previews for category and service pages, structured data on creator pages; search result pages are not indexed.
- Sign-in limit per IP raised from 20 to 60 an hour (mobile networks share IPs).
- Tests: 95 RLS checks (41 new), 56 unit tests, 44 browser tests (mobile + desktop) including search, filters, saving and the planner.

## Milestone 3 — Creator ecosystem (7 Dec 2026, approved 15 Dec 2026)

- Studio: profile editor (photo, intro, city, phone, WhatsApp, categories, specialties, starting price), portfolio (multi-photo upload, captions, reorder, remove), services with cover photos, packages (inclusions) and planner options (durations and add-ons), linked portfolio photos.
- Publish checklist on the Studio overview and profile page; the database refuses to publish an incomplete profile.
- Public creator page `/creator/{slug}` with SEO metadata, portfolio, services and packages; owners see a draft preview; Call and WhatsApp behind sign-in (numbers never in the page HTML).
- Images resized and stripped of location data in the browser, re-checked on the server, stored in Cloudflare R2 (local folder in development).
- Database: creator categories, portfolio items, services, packages, package options, service photo links; search vector; per-creator limits; RLS for all (30 new checks).
- Demo data: 12 demo creators with placeholder images (local only).
- Fixes: forms keep what you typed after an error (including onboarding); Studio/Admin menu no longer makes pages scroll sideways on phones.
- Tests: 54 RLS checks, 48 unit tests, 40 browser tests (mobile + desktop) including the full creator journey.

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
