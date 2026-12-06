-- Explicit table privileges for the Data API roles.
--
-- Supabase projects created after 30 May 2026 no longer grant anon/authenticated
-- access to new public tables by default (local CLI databases still do). Without
-- these grants, every query from the app fails on the hosted project even though
-- the RLS policies allow it. RLS still decides which rows each role can touch;
-- these grants only say which operations the role may attempt at all.

-- Start from nothing so local databases (which still have the old broad defaults)
-- behave exactly like the hosted project. Revoking table privileges also drops
-- column privileges, so the profiles column grant is restated below.
revoke all on public.cities, public.categories, public.reserved_slugs, public.profiles,
  public.user_interests, public.creator_profiles, public.rate_limits from anon, authenticated;

-- Reference data: anyone can read; writes are limited to admins by RLS.
grant select on public.cities, public.categories, public.reserved_slugs to anon, authenticated;
grant insert, update, delete on public.cities, public.categories, public.reserved_slugs to authenticated;

-- Profiles: signed-in users read their own row (RLS). Updates stay column-limited
-- by the grant in the accounts migration; inserts come only from the signup trigger.
grant select on public.profiles to authenticated;
grant update (full_name, avatar_path, city_id, onboarded_at) on public.profiles to authenticated;

-- Interests: users manage their own rows (RLS).
grant select, insert, delete on public.user_interests to authenticated;

-- Creator profiles: published ones are public; owners create and edit their own.
-- Delete stays revoked (see accounts migration).
grant select on public.creator_profiles to anon, authenticated;
grant insert, update on public.creator_profiles to authenticated;

-- The server's service role bypasses RLS but still needs table privileges.
grant all on public.cities, public.categories, public.reserved_slugs, public.profiles,
  public.user_interests, public.creator_profiles, public.rate_limits to service_role;
