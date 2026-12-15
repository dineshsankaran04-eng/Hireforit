# CLAUDE.md — HireForIt

Guidance for AI coding agents and developers. Also read `AGENTS.md` (Next.js 16 notes: check `node_modules/next/dist/docs/` before using framework APIs).

## Current milestone

Milestone 3 (creator ecosystem) built on `feature/creator-ecosystem`, awaiting founder approval. Milestone 2 (authentication) is approved and live on the hosted Supabase project `hireforit-dev` (Mumbai). Next: Milestone 4 (customer discovery). Do not start it until the founder says so.

## Read first

`docs/PRD.md`, `docs/ARCHITECTURE.md` (section 9 has implementation decisions), `docs/DATABASE.md`, `docs/SECURITY.md`, `docs/DESIGN_SYSTEM.md`, `docs/ROADMAP.md`.

## Hard rules

- Work milestone by milestone; stop for founder approval at the end of each.
- **Never push to GitHub or merge to `main` without the founder's explicit approval.**
- V1 login: email + Google only. No phone OTP.
- Zero-spend stack (D8): Supabase Free (data, auth), Cloudflare R2 (images, backups), Workers free tier. No Supabase Storage, no Cloudflare Images, no paid services without approval.
- Package planner is in V1; prices are always recomputed on the server.
- No payments, bookings, calendars, chat or other out-of-scope features. Ideas go to `docs/FUTURE_ROADMAP.md`.
- Every table has RLS, with pgTAP tests in `supabase/tests`. Every write is a server action: Zod → `getActiveAccount()`/guards in `lib/auth` → permission check → write.
- Every new table states its grants to `anon`, `authenticated` and `service_role` in its migration (hosted projects have no default grants).
- After a migration, regenerate types: `npm run db:types`.
- Service-role client only via `lib/supabase/admin.ts`, server-side.
- Forms that post to server actions use `useActionForm` (`lib/utils/use-action-form.ts`) so typed values survive validation errors.
- Use tokens (`app/globals.css`) and `components/ui`; don't hardcode colours or duplicate components.
- Server → client props must be serialisable (pass keys, not icon components).
- Keep `middleware.ts` (Edge) and `cacheComponents: false` until OpenNext fully supports Node proxy and Cache Components.
- Prices: "Starting from ₹X" / "From ₹X". Experiences are never labelled "verified".
- Keep docs accurate to what's built.

## Commands

`npm run dev` · `npm run check` · `npm run build` · `npm run test:e2e` · `npm run cf:build` · `npm run db:new <name>` · `npm run db:reset`

## Known limitations

- OpenNext Cloudflare build isn't fully supported on Windows; use CI or WSL.
- Build prints a "middleware is deprecated" notice; intentional (see ARCHITECTURE.md section 9).
- Studio Experiences, Notifications, Analytics, Settings and all Admin sections are placeholders until Milestones 6–7; access checks are live.
- Images: `.media/` folder locally (`npm run db:seed-media` for demo images); R2 binding `MEDIA` in production (docs/ARCHITECTURE.md section 6).
- Browser tests for sign-in need local Supabase (`npm run db:start`, Docker).
