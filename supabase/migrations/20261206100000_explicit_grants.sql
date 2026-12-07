-- Explicit table privileges for the Data API roles.
-- Newer hosted Supabase projects no longer grant anon/authenticated/service_role
-- access to new public tables by default, so every table states its grants here.
-- RLS policies still decide which rows each role sees; these grants only open the door.
-- Rule for later migrations: every new table adds its own grants (docs/DATABASE.md section 5).

-- Start from nothing so local databases (the CLI still applies the old broad defaults)
-- behave exactly like the hosted project. Revoking table privileges also drops column
-- privileges, so the profiles column grant is restated below. On hosted projects
-- created without the defaults this revoke is a no-op.
revoke all on public.cities, public.categories, public.reserved_slugs, public.profiles,
  public.user_interests, public.creator_profiles, public.rate_limits from anon, authenticated;

-- Reference data: everyone reads; admins write (through RLS "admin write" policies).
grant select on public.cities, public.categories, public.reserved_slugs to anon, authenticated;
grant insert, update, delete on public.cities, public.categories, public.reserved_slugs to authenticated;

-- Profiles: read own row; update only the user-editable columns (granted in the accounts migration).
grant select on public.profiles to authenticated;
grant update (full_name, avatar_path, city_id, onboarded_at) on public.profiles to authenticated;

-- Interests: private to the owner (RLS "user_interests: own").
grant select, insert, delete on public.user_interests to authenticated;

-- Creator profiles: public reads published rows; owners create and edit their own. No deletes.
grant select on public.creator_profiles to anon, authenticated;
grant insert, update on public.creator_profiles to authenticated;

-- Server-side admin client (service role, bypasses RLS) needs full access to app tables.
grant all on public.cities, public.categories, public.reserved_slugs, public.profiles,
  public.user_interests, public.creator_profiles, public.rate_limits to service_role;
