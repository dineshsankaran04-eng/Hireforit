# Security audit, Milestones 1–4 (Pass A)

Date: 15 Dec 2026. Method: `owasp-security` skill (OWASP Top 10:2025, ASVS 5.0), review workflow and triage rubric.
Scope: everything on `feature/customer-discovery` (902cf17): middleware, auth, onboarding, Studio, media, discovery, planner, migrations and RLS.
Each finding was traced from an entry point to its effect before being listed. Fix status is tracked in Pass B.

## Entry points and trust boundaries

- Pages and route handlers: `/auth/callback`, `/media/[...key]`, all pages under `app/`.
- Server actions: `features/auth/actions.ts`, `features/onboarding`, `features/creators/actions.ts`, `features/studio/actions.ts`, `features/plans/actions.ts`.
- **The Supabase Data API itself**: anyone can call it with the public key, and a signed-in person with their own session. RLS, column grants and database functions are the real boundary; server actions are a second layer.
- Uploaded image bytes; `?next=` return paths; search URL parameters.

## Findings

### High

**H1. A creator can delete or reuse another creator's images** (A01 Broken Access Control, IDOR)
`features/studio/actions.ts:150`, `:275`, `:387`, `:411` with the column grants in `supabase/migrations/20261207100000_creator_ecosystem.sql:449-463`.
Creators may update `creator_profiles.avatar_path`, `services.cover_path` and `portfolio_items.image_path`/`thumb_path` directly through the Data API. Studio actions later delete "the old file" using whatever path is stored. Image keys are public (they appear in page HTML), so a creator can store another creator's key in their own row, then replace or delete their own photo, and the server deletes the other creator's file. The same write also lets them show someone else's photo as their own.
Fix: database checks that every stored path sits under that creator's own folder (`avatars/<creator id>/…`, `portfolio/<creator id>/…`, `services/<creator id>/…`), and `deleteImages` only deletes keys under the acting creator's folder.

### Medium

**M1. Content-Security-Policy has no script or resource rules** (A02 Security Misconfiguration)
`next.config.ts:9-17`. Only `frame-ancestors`, `base-uri`, `form-action` and `object-src` are set. `docs/SECURITY.md` promises a strict CSP. There is no XSS sink today (React escaping; the one `dangerouslySetInnerHTML` is escaped JSON-LD), so this is defence in depth.
Fix: add `default-src 'self'`, `img-src`, `connect-src` (Supabase), `font-src`, `frame-src`, `script-src` and `style-src`. A nonce-based `script-src` forces every page to render per request; decide that at launch (Milestone 8) and record it.

### Low

**L1. Planner contact reveals skip the contact limit** (A06 Insecure Design)
`features/plans/actions.ts` `submitPlan(..., "call" | "whatsapp")` is limited by `plansPerUser` (60/hour) but not `contactRevealPerUser` (30/hour), so one account can get numbers up to 90 times an hour. Each reveal is still logged.
Fix: also apply the contact limit before revealing.

**L2. Server actions with direct arguments skip runtime validation** (A05 Input Handling; CLAUDE.md rule)
`updateCaption`, `movePortfolioItem`, `deletePortfolioItem`, `updateService`, `uploadServiceCover`, `deleteService`, `setServiceImages`, `savePackage`, `deletePackage` take ids and strings straight from the browser. Server action arguments are not type-checked at run time. RLS still blocks cross-account writes, but a wrong type throws a server error (for example `caption.trim` on a non-string), and the rule "Zod first" isn't followed.
Fix: validate ids as UUIDs and strings with Zod at the top of each.

**L3. Raw database messages can reach the person** (A10 Mishandling of Exceptional Conditions)
`features/plans/actions.ts` `planErrorMessage` returns `error.message` for codes 23514 and 22023. Our triggers write friendly messages, but a check-constraint failure under the same code would show its internal name.
Fix: map known trigger messages; otherwise a generic line.

**L4. Email addresses stored in rate-limit keys** (A04 Cryptographic Failures, data minimisation)
`features/auth/actions.ts` uses `login:email:<address>` as the rate-limit key, so addresses sit in `rate_limits` for up to a day.
Fix: hash the address (SHA-256) in the key.

### Informational (no change needed now)

- `getClientIp` falls back to `X-Forwarded-For` when `CF-Connecting-IP` is missing. On Cloudflare that header is always set by Cloudflare and can't be forged; off Cloudflare the per-IP limit could be bypassed.
- The only key found in git history is the public local-development Supabase key in `.github/workflows/ci.yml` (same for every Supabase CLI install). No real secrets are committed.
- `npm audit --omit=dev`: 0 known vulnerabilities.
- Checked and fine: open redirects (`safeNextPath`), session handling and sign-out, admin and Studio guards, RLS on every table (95 pgTAP checks), phone-number privacy (column grants), server-computed plan prices, image upload checks by bytes and random keys, JSON-LD escaping, search input (parameterised; words split before building the query).

## Pass B: fixes (15 Dec 2026)

| Finding | Status       | Change                                                                                                                                                                                                                                                       |
| ------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| H1      | Fixed        | Migration `20261215200000_media_paths_owned.sql`: check constraints keep avatar, cover and portfolio paths inside the owner's folder. `deleteImages(creatorId, keys)` skips keys outside that folder (`isOwnedMediaKey`). 4 new pgTAP checks, 1 unit test.   |
| M1      | Partly fixed | Full CSP: `default-src 'self'`, images, fonts, Supabase connections, no frames, form targets. `script-src` still allows inline scripts (Next.js bootstrap); a nonce policy is a launch decision (Milestone 8). Checked with no CSP errors on the main pages. |
| L1      | Fixed        | `submitPlan` applies the contact limit before calling or sharing.                                                                                                                                                                                            |
| L2      | Fixed        | Studio actions validate ids (UUID) and argument types before anything else.                                                                                                                                                                                  |
| L3      | Fixed        | Only known trigger messages are shown; anything else is generic.                                                                                                                                                                                             |
| L4      | Fixed        | Email rate-limit keys use a SHA-256 hash of the address.                                                                                                                                                                                                     |
