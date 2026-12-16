# CLAUDE.md — HireForIt

Guidance for AI coding agents and developers. Also read `AGENTS.md` (Next.js 16 notes: check `node_modules/next/dist/docs/` before using framework APIs).

## Current milestone

Milestones 3 (creator ecosystem) and 4 (customer discovery) approved and merged to `main` (15 Dec 2026), with the skills setup and quality pass. Milestone 5 (Explore) approved and merged (15 Dec 2026). Milestone 6 (community experiences) approved and merged (16 Dec 2026). Milestone 7 (Studio and Admin) approved and merged (16 Dec 2026). Images are in Supabase Storage (16 Dec 2026). Milestone 8 (launch readiness) built on `feature/launch-readiness`, waiting for approval. Milestones 2–7 are live on the hosted Supabase project `hireforit-dev` (Mumbai).

## Read first

`docs/PRD.md`, `docs/ARCHITECTURE.md` (section 9 has implementation decisions), `docs/DATABASE.md`, `docs/SECURITY.md`, `docs/DESIGN_SYSTEM.md`, `docs/ROADMAP.md`.

## Hard rules

- Work milestone by milestone; stop for founder approval at the end of each.
- **Never push to GitHub or merge to `main` without the founder's explicit approval.**
- V1 login: email + Google only. No phone OTP.
- Zero-spend stack (D8): Supabase Free (data, auth and, since 16 Dec 2026, image storage in the public `media` bucket), free hosting. No Cloudflare Images, no paid services without approval.
- Package planner is in V1; prices are always recomputed on the server.
- No payments, bookings, calendars, chat or other out-of-scope features. Ideas go to `docs/FUTURE_ROADMAP.md`.
- Every table has RLS, with pgTAP tests in `supabase/tests`. Every write is a server action: Zod → `getActiveAccount()`/guards in `lib/auth` → permission check → write.
- Phone numbers: never select `contact_phone`/`whatsapp_phone` from pages; use `has_contact_phone`/`has_whatsapp`, and the `reveal_creator_contact`/`share_plan`/`my_creator_contact` functions. New `creator_profiles` columns pages need go into its column select grant.
- Import Zod as `import { z } from "@/lib/config/zod"` (jitless mode for the CSP).
- Image paths stored in the database must be inside the owner's folder (`<kind>/<creator id>/…`, or `experiences/<experience id>/…`); delete files only with `deleteImages(ownerId, keys)`.
- Every new table states its grants to `anon`, `authenticated` and `service_role` in its migration (hosted projects have no default grants).
- After a migration, regenerate types: `npm run db:types`.
- Service-role client only via `lib/supabase/admin.ts`, server-side.
- Forms that post to server actions use `useActionForm` (`lib/utils/use-action-form.ts`) so typed values survive validation errors.
- Use tokens (`app/globals.css`) and `components/ui`; don't hardcode colours or duplicate components.
- Server → client props must be serialisable (pass keys, not icon components).
- Keep `middleware.ts` (Edge) and `cacheComponents: false` until OpenNext fully supports Node proxy and Cache Components.
- Prices: "Starting from ₹X" / "From ₹X". Experiences are never labelled "verified".
- Keep docs accurate to what's built.

## Skills and the per-milestone quality routine

Project skills live in `.claude/skills/` (Impeccable, owasp-security, web quality) and official plugins are enabled in `.claude/settings.json` (frontend-design, security-guidance, pr-review-toolkit). See `.claude/skills/SOURCES.md`. Design work follows `PRODUCT.md` and `DESIGN.md`; refine the existing look, don't replace it. Security reviewers also read `.claude/claude-security-guidance.md`.

At the end of every milestone, before asking for approval, on that milestone's changes only, committing after each:

1. Security review with owasp-security; fix High and Medium findings.
2. Code review and cleanup (pr-review-toolkit criteria: bugs, silent failures, simplification); behaviour unchanged.
3. Design check with Impeccable's detector on the new pages, phone and desktop (`.claude/skills/impeccable/scripts/impeccable detect --json --viewport 390x844 <urls>`).
4. Web quality audit (Lighthouse: performance, accessibility, SEO, best practices).
   Record results in `docs/reviews/`. The first full pass is `docs/reviews/2026-12-15-quality-pass.md`.

## Commands

`npm run dev` · `npm run check` · `npm run build` · `npm run test:e2e` · `npm run cf:build` · `npm run db:new <name>` · `npm run db:reset`

## Known limitations

- OpenNext Cloudflare build isn't fully supported on Windows; use CI or WSL.
- Build prints a "middleware is deprecated" notice; intentional (see ARCHITECTURE.md section 9).
- Admin changes go through the audited `admin_*` database functions only; don't write admin updates directly to tables.
- Images: `.media/` folder locally (`npm run db:seed-media` for demo images); Supabase Storage bucket `media` in production, written only by the server's service role (docs/ARCHITECTURE.md section 6). `npm run media:upload` copies demo and local images to the bucket.
- Browser tests for sign-in need local Supabase (`npm run db:start`, Docker).
