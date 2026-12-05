# Contributing

1. Read `CLAUDE.md` and the docs in `docs/` first.
2. Branch from `main`: `feature/<area>` (e.g. `feature/authentication`).
3. Small commits with clear messages (`feat: add login dialog`, `fix: …`, `docs: …`).
4. Before every commit: `npm run check`. Before a pull request: `npm run build && npm run test:e2e`.
5. New UI uses `components/ui` and design tokens; no hard-coded colours.
6. New data: a migration with RLS and policies, plus RLS tests.
7. Every write goes through a server action: validate with Zod → check the user on the server → write.
8. Update the docs and `docs/CHANGELOG.md` in the same change.
9. Nothing is pushed to GitHub without the founder's approval.
