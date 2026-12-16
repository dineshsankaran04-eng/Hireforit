-- Milestone 8: admins change other people's data only through the audited
-- admin_* functions (Milestone 7), never by writing to tables directly.
-- Closes the Low finding in docs/reviews/2026-12-16-milestone-7.md: these older
-- policies let a signed-in admin update rows through the API without an audit entry.
-- Admin reads are unchanged. reserved_slugs keeps its admin policy (managed in SQL,
-- not by the app).

drop policy if exists "categories: admin write" on public.categories;
drop policy if exists "cities: admin write" on public.cities;
drop policy if exists "creator_profiles: admin update" on public.creator_profiles;
drop policy if exists "portfolio_items: admin edit" on public.portfolio_items;
drop policy if exists "profiles: admin update" on public.profiles;
