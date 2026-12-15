# Project skills

Skills in this folder load automatically in every Claude Code session opened in this repository.
They were chosen by the founder (15 Dec 2026, "Claude Code skills setup and mid-build quality pass").
The community skills were read before they were added, and each is pinned to the commit below.
To update one, copy the newer folder from its repository, read the changes, and update this file.

| Skill folder | Source | Commit | Licence | Notes |
|---|---|---|---|---|
| `impeccable/` | github.com/pbakaus/impeccable (`.claude/skills/impeccable`) | a5e8518 (v4.13.16) | Apache-2.0 | Design critique, audit and polish. Its `scripts/impeccable` launcher downloads a helper binary from the project's GitHub releases on first use and checks it against `scripts/engine-checksums.txt`; the binary goes in `scripts/bin/` (git-ignored). If it can't run, the skill falls back to reading PRODUCT.md and DESIGN.md. Its optional edit hook is off unless someone runs `impeccable hooks on`. |
| `owasp-security/` | github.com/agamm/claude-code-owasp (`.claude/skills/owasp-security`) | 1ae29cb | MIT | OWASP Top 10:2025 and ASVS 5.0 review guidance. Text only. |
| `web-quality-audit/`, `performance/`, `core-web-vitals/`, `accessibility/`, `seo/`, `best-practices/` | github.com/addyosmani/web-quality-skills (`skills/`) | afa8da9 (v2.0.0) | MIT | Pre-launch quality checks. Text, plus a read-only HTML checker `web-quality-audit/scripts/analyze.sh` (needs `jq`). |

Plugins from Anthropic's official marketplace are switched on for this project in `.claude/settings.json`
(source: github.com/anthropics/claude-plugins-official, checked at 13c93bd):

- `frontend-design`: guidance for distinctive, non-generic UI.
- `security-guidance`: pattern warnings on every edit, plus a model review at the end of each turn and on each commit (uses extra Claude usage). Needs Python 3.10+ on PATH. Project rules for it are in `.claude/claude-security-guidance.md`. Turn layers off with `ENABLE_STOP_REVIEW=0` / `ENABLE_COMMIT_REVIEW=0`.
- `pr-review-toolkit`: `/pr-review-toolkit:review-pr` and review agents, including `code-simplifier`.

On a new clone, Claude Code asks to install the enabled plugins; or run once per plugin:
`claude plugin install <name>@claude-plugins-official --scope project`.

Left out on purpose (see the founder's doc): UI UX Pro Max, Superpowers, Vercel Web Design Guidelines.
