# Milestone 8 (launch readiness): launch report

Scope: `git diff main...feature/launch-readiness`, plus checks on the live site https://hireforit.vercel.app (16 Dec 2026). Routine from CLAUDE.md.

## What's ready

| Area           | Status                                                                                                                                                                                                                               |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Hosting        | Live on Vercel (free), deploying `main`. Security headers (CSP, HSTS, frame, content-type, referrer, permissions) confirmed on the live site. `/admin` returns 404 to visitors.                                                      |
| Database       | Supabase Free, `hireforit-dev` (Mumbai). Migrations through Milestone 7 and the image bucket applied. 217 database access tests pass locally.                                                                                        |
| Images         | Supabase Storage bucket `media`; server-only writes.                                                                                                                                                                                 |
| Backups        | Nightly encrypted backup with an automatic restore into a fresh database and a row-count check. Tested end to end locally (backup → decrypt → restore → counts match). **Needs two GitHub secrets from the founder before it runs.** |
| Legal          | Privacy policy (`/privacy`) and terms (`/terms`), linked from the footer and the sign-in panel. **Drafts: need the founder's review, ideally with legal advice under the DPDP Act 2023, and a contact email.**                       |
| Search engines | `robots.txt` blocks Studio, Admin and Account; the sitemap lists public pages on the live address; favicon and app icons added.                                                                                                      |
| Tests          | 76 unit tests, 217 database tests and 61 browser tests on phone and desktop pass.                                                                                                                                                    |

## Security review (owasp-security)

Entry points changed: two static pages, a notice read from the address (fixed messages only, nothing from the address is shown), a migration that removes permissions, and the backup workflow.

- **Fixed (was Low): admin writes bypassing the audit log.** The older admin write policies on categories, cities, profiles, creator profiles and portfolio images are gone; admin changes go only through the audited functions. Database tests updated to prove direct writes are refused.
- Backups: the passphrase is passed to gpg on a file descriptor, never on the command line or in logs; the database address is a GitHub secret (masked in logs, not available to pull requests from forks); the workflow has read-only repository permissions; artifacts are AES-256 encrypted because the repository is public; the job uploads the backup before the restore check so a failed check still leaves the backup.
- **Info: the GitHub repository is public.** No secrets are in it (checked: `.env.local` is ignored, the only keys in the code are the local Supabase CLI demo keys). Making it private is free and recommended if the code shouldn't be visible; GitHub Pages is also switched on for it.
- **Low (accepted): GitHub Actions are pinned to version tags, not commit hashes** (as in the existing CI). Acceptable for a small project; pin to hashes if more people get write access.

No High or Medium findings.

## Code review

- After deleting an account or a creator profile, people now see a confirmation instead of landing on the page silently.
- The restore check first failed on Supabase-managed storage tables; backups now contain the app and account data only (images live in the bucket), which restores cleanly.

## Design (Impeccable detector)

`/privacy`, `/terms` and the home page at 390×844 and 1440×900: three advisory one-word last lines, fixed with balanced line wrapping. No other findings.

## Lighthouse (mobile)

Local production build:

| Page                                 | Performance | Accessibility | Best practices | SEO  |
| ------------------------------------ | ----------- | ------------- | -------------- | ---- |
| `/`                                  | 92          | 100           | 100            | 100  |
| `/search?q=wedding`                  | 86          | 100           | 100            | 66\* |
| `/category/photographers`            | 89          | 100           | 100            | 100  |
| `/creator/[slug]`                    | 86          | 100           | 100            | 100  |
| `/creator/[slug]/services/[service]` | 89          | 100           | 100            | 100  |
| `/explore`                           | 99          | 100           | 100            | 100  |
| `/privacy`                           | 93          | 100           | 100            | 100  |
| `/terms`                             | 98          | 100           | 100            | 100  |
| `/login`                             | 96          | 100           | 100            | 63\* |

\* Search results and sign-in are `noindex` on purpose. Best practices is now 100 everywhere because of the new favicon. Accessibility on `/privacy` and `/terms` went from 96 to 100 after underlining links inside text.

Live site (before this branch; images couldn't be loaded from the test machine, so image timings aren't included): home 94/100/96/100, Explore 98/100/96/100, creator page 85/100/96/100, category 98/100/96/100. The 96 is the missing favicon, fixed in this branch.

The creator page is the slowest (largest image about 3 s on a slow phone connection). It already loads first and eagerly; a smaller first image for phones is a possible later improvement.

## Before public launch (founder)

1. Review `/privacy` and `/terms`; set `NEXT_PUBLIC_CONTACT_EMAIL` on Vercel to the address people should write to.
2. Add the `SUPABASE_DB_URL` and `BACKUP_PASSPHRASE` secrets in GitHub (docs/DEPLOYMENT.md, Backups), then run "Nightly database backup" once from the Actions tab.
3. Decide whether the GitHub repository should be private.
4. Optional: a custom domain (docs/FUTURE_ROADMAP.md).
