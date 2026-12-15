# Quality pass, Milestones 1–4

Date: 15 Dec 2026. Branch `quality-pass` (from `feature/customer-discovery`), one commit per pass.
Skills: see `.claude/skills/SOURCES.md`.

| Pass               | Skill                                                                              | Result                                                                                                                                                                                                         | Commit               |
| ------------------ | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| Setup              | —                                                                                  | Six skills added to the project; PRODUCT.md and DESIGN.md written from the approved docs so design tools follow the existing look                                                                              | `911a094`, `7c47340` |
| A. Security report | owasp-security                                                                     | 1 high, 1 medium, 4 low: `docs/reviews/2026-12-15-security-audit.md`                                                                                                                                           | report only          |
| B. Security fixes  | owasp-security                                                                     | All fixed; CSP script rule left for launch. 4 new database checks                                                                                                                                              | `b304502`            |
| C. Code review     | pr-review-toolkit (code-reviewer, silent-failure-hunter, code-simplifier criteria) | Database read failures used to show as empty pages ("No plans yet"); they now show the error screen with Try again, and are logged                                                                             | `fb03697`            |
| D. Design          | impeccable (detector on 6 pages, phone and desktop), frontend-design               | Hero and sign-in tagline contrast, form placeholder contrast (new token `ink-400`), heading order on result pages, fewer one-word last lines, steady skip link. Detector now reports nothing on the main pages | `05b0600`            |
| E. Web quality     | web-quality-audit (Lighthouse 12, mobile)                                          | See below                                                                                                                                                                                                      | this commit          |

## Pass E: Lighthouse (mobile, local production build)

| Page                      | Performance | Accessibility | Best practices | SEO                         |
| ------------------------- | ----------- | ------------- | -------------- | --------------------------- |
| Home                      | 94–96       | 100           | 96             | 100                         |
| Search                    | 92          | 100           | 96             | 66 (not indexed on purpose) |
| Creator profile           | 89          | 100           | 96             | 100                         |
| Service page with planner | 85–92       | 100           | 96             | 100                         |
| Sign in                   | 96          | 100           | 96             | 63 (not indexed on purpose) |

Fixed: Zod's speed-up probe tripped the new Content-Security-Policy in the browser. Zod now runs in jitless mode (`lib/config/zod.ts`; ESLint stops direct `zod` imports).

Left as is, with reasons:

- About 105 KB of unused JavaScript per page, mostly the Supabase browser client used by the header's sign-in state. Worth revisiting in Milestone 8 with real-device numbers.
- Back/forward cache is off because signed-in pages send `Cache-Control: no-store` (session cookies). Intended.
- Local LCP 2.4–3.6 s under Lighthouse's slow-4G simulation; the largest element is the first photo. Re-measure on Cloudflare in Milestone 8 (risk R3).
- Console 404s in the local run came from test-created creators whose image files had been cleaned up; not an app issue.
