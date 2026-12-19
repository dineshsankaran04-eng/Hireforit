# HireForIt Development Roadmap, Risks and Costs

Status: Milestones 0–8 approved; V1 is live at https://hireforit.vercel.app. Remaining founder steps are in docs/reviews/2026-12-16-milestone-8-launch.md. Each milestone ends with a demo, a test report and a stop for founder approval. Nothing is pushed to GitHub without approval.

## 1. Milestones

| # | Milestone | What you'll be able to see | Main external setup needed from you |
|---|---|---|---|
| 0 | Discovery & planning | These documents, tokens, sitemap, ERD | Answer open questions |
| 1 | Foundation | App runs on your PC with the purple design system, navigation shell, empty pages, tests running | Create free Supabase and Cloudflare accounts; install Node.js 22 LTS and Git on your PC |
| 2 | Authentication & users | Sign in with email or Google, onboarding, protected actions, login dialog, role checks | Google Cloud OAuth client (free); SMTP provider account (free tier) |
| 3 | Creator ecosystem | Creator onboarding, profile, portfolio uploads (to R2), services, packages and planner options, public profile page | None until deployment: images are stored locally in development; the R2 bucket is created in Milestone 8 |
| 4 | Customer discovery | Home, categories, search with filters, profile and service pages, **package planner and My plans**, Call/WhatsApp, SEO | — |
| 5 | Explore | Pinterest-style masonry, infinite scroll, image detail, related content | — |
| 6 | Community experiences | Post experiences, tag creators, consent, reports, notifications | — |
| 7 | Studio & Admin | Creator dashboard and analytics; admin moderation, suspensions, categories, audit log | — |
| 8 | Launch readiness | Full E2E/security/accessibility tests, deployment pipeline, nightly backups tested with a restore, launch report | Domain is optional (free workers.dev address works) |

Order note: Milestones 3–7 each build on the one before. Seed data arrives in Milestone 3 so discovery pages have something to show early.

## 2. GitHub issues

On approval of Milestone 0 and with your OK to write to GitHub, one issue per milestone task will be created in `dineshsankaran04-eng/Hireforit` with a milestone label.

## 3. Technical risks

| # | Risk | Impact | Mitigation |
|---|---|---|---|
| R1 | **OpenNext on Windows:** the Cloudflare build isn't fully supported on Windows | Can't test production build locally | Develop with `next dev` on Windows; build and deploy in GitHub Actions (Linux). Optional WSL. |
| R2 | **Cloudflare Worker size:** 3 MiB compressed on the free plan, 10 MiB on paid ($5/month) | Deploy may fail as the app grows | Keep client bundles lean; measure from Milestone 1; budget the $5 plan for launch |
| R3 | **Cloudflare free CPU limit:** 10 ms per request | Server-rendered pages may exceed it | Measure in Milestone 4; Workers Paid ($5/month) raises it greatly |
| R4 | **TypeScript 7** (new native compiler) is now the latest; Next.js tooling may lag | Build errors | Pin TypeScript 5.x unless Next.js officially supports 7 at Milestone 1 |
| R5 | **Login emails:** Supabase's default sender only reaches team members and ~2/hour | Real users can't sign in by email | Custom SMTP from Milestone 2 (free tier providers); Google login as the main path |
| R6 | **Image processing:** paid transformation services are avoided | Image quality or upload speed on old phones | Resize to WebP in the browser before upload; server validates; consider Cloudflare Images later if needed |
| R7 | **Supabase free plan** pauses after 7 days with almost no database activity, and has no backups | Site offline; data loss risk | A live site with visitors stays active; a free daily scheduled ping (Cloudflare Cron) guarantees it. Nightly `pg_dump` backup via GitHub Actions to a private R2 bucket, with a tested restore. A paused project can be resumed with data intact. |
| R12 | **Free-plan ceilings**: 500 MB database, 50k monthly users (Supabase); 1 GB images and 5 GB image downloads a month (Supabase Storage, since 16 Dec 2026); 100k requests/day and 3 MiB app size (Workers) | Hitting a limit at growth | Lean schema, images in R2, usage dashboard checked monthly; upgrade only when real traffic justifies it and you approve |
| R8 | **Spam and fake reviews** (no approval, no transaction proof) | Trust damage | Login required, rate limits, reports, auto-hide threshold, admin tools, "not verified" wording |
| R9 | **Masonry performance** with many images | Slow Explore on phones | Stored width/height, thumbnails, lazy loading, cursor pagination, virtualisation if needed |
| R10 | **Scope creep** (phone OTP, chat, payments) | Delays | `FUTURE_ROADMAP.md`; founder decides |
| R11 | Legal: privacy policy, terms, consent for publishing images under India's DPDP Act | Launch blocker | Draft in Milestone 8 for founder/legal review |

## 4. Third-party services and costs (decision D8: zero spend)

Prices checked 5 Dec 2026 from official pages; verify again before any upgrade.

| Service | Used for | Free allowance | What happens at the limit |
|---|---|---|---|
| Supabase Free | Database, login | 2 projects, 500 MB database, 50k monthly users, 5 GB egress; pauses after 7 quiet days; no backups | Pro is $25/month, only if you choose later |
| Cloudflare R2 | All images + backups | 10 GB storage, 1M uploads and 10M reads a month, **no download fees** | $0.015 per GB-month after 10 GB |
| Cloudflare Workers Free | Hosting the app | 100k requests/day, 10 ms CPU per request, 3 MiB app size, free `workers.dev` address | Paid is $5/month; only if limits are hit (risks R2, R3) |
| GitHub | Code, CI, nightly backup job | Free private repo, 2,000 Actions minutes/month | — |
| Google OAuth | "Sign in with Google" | Free | — |
| SMTP email (e.g. Brevo free) | Login emails | About 300 emails/day free | Paid plans only at high volume |
| Domain | Not yet (D8) | `*.workers.dev` address is free | ~₹800–1,500/year when you want one |
| SMS OTP | Not used in V1 (D1) | — | — |

**Estimated running cost: ₹0/month** for development and for launch at early-stage traffic. Upgrades are never made without your approval.

**Is the free setup suitable?** Yes for building, testing and an early launch with real users. The two real gaps in Supabase Free (pausing and no backups) are covered by the daily ping and our own nightly backups, and the storage gap is covered by R2. Expect to revisit when you have thousands of active users a day or the database nears 500 MB.

## 5. Status

- [x] Milestone 0 drafted
- [x] Milestone 0 approved by founder (5 Dec 2026)
- [x] Milestone 1 approved (5 Dec 2026)
- [x] Milestone 2 approved (6 Dec 2026)
- [x] Milestone 3 approved (15 Dec 2026)
- [x] Milestone 4 approved and merged (15 Dec 2026)
- [x] Milestone 5 approved and merged (15 Dec 2026)
- [x] Milestone 6 approved and merged (16 Dec 2026)
- [x] Milestone 7 approved and merged (16 Dec 2026)
- [x] Milestone 8 approved and merged (19 Dec 2026)
