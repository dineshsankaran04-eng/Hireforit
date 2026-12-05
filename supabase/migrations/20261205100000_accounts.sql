-- Milestone 2: accounts, roles and reference data.
-- Tables: cities, categories, profiles, user_interests, creator_profiles (core columns),
--         rate_limits (internal).
-- Every table has Row Level Security. See docs/DATABASE.md section 5.

------------------------------------------------------------------------------
-- Reference data: cities and categories (admin-managed, public read)
------------------------------------------------------------------------------

create table public.cities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  state text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  icon text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger cities_updated_at before update on public.cities
  for each row execute function public.set_updated_at();
create trigger categories_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

------------------------------------------------------------------------------
-- Profiles: one row per account (brief entity "users")
------------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (char_length(full_name) between 1 and 80),
  avatar_path text,
  city_id uuid references public.cities (id) on delete set null,
  is_admin boolean not null default false,
  status text not null default 'active' check (status in ('active', 'suspended')),
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_city_idx on public.profiles (city_id);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create table public.user_interests (
  user_id uuid not null references public.profiles (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, category_id)
);

create index user_interests_category_idx on public.user_interests (category_id);

------------------------------------------------------------------------------
-- Creator profiles (core columns; Milestone 3 adds bio, contact, prices, search)
------------------------------------------------------------------------------

create table public.creator_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 60),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 40),
  city_id uuid references public.cities (id) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'published', 'suspended')),
  published_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index creator_profiles_status_city_idx on public.creator_profiles (status, city_id);

create trigger creator_profiles_updated_at before update on public.creator_profiles
  for each row execute function public.set_updated_at();

-- Slugs that would collide with app routes or impersonate the platform.
create table public.reserved_slugs (slug text primary key);
insert into public.reserved_slugs (slug) values
  ('admin'), ('administrator'), ('studio'), ('api'), ('login'), ('logout'), ('signup'), ('register'),
  ('account'), ('settings'), ('saved'), ('explore'), ('search'), ('categories'), ('creator'), ('creators'),
  ('service'), ('services'), ('onboarding'), ('auth'), ('help'), ('support'), ('about'), ('terms'),
  ('privacy'), ('contact'), ('hireforit'), ('hire-for-it'), ('official'), ('team'), ('staff'),
  ('moderator'), ('design-system'), ('plans'), ('experiences'), ('null'), ('undefined');

create or replace function public.check_creator_slug()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (select 1 from public.reserved_slugs r where r.slug = new.slug) then
    raise exception 'This profile address is reserved' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger creator_profiles_slug_check before insert or update of slug on public.creator_profiles
  for each row execute function public.check_creator_slug();

------------------------------------------------------------------------------
-- Helper functions used by policies (security definer, fixed search_path)
------------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.is_admin and p.status = 'active' from public.profiles p where p.id = auth.uid()),
    false
  );
$$;

create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select p.status = 'active' from public.profiles p where p.id = auth.uid()), false);
$$;

create or replace function public.owns_creator(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.creator_profiles c where c.id = target and c.owner_id = auth.uid()
  );
$$;

revoke execute on function public.is_admin(), public.is_active_user(), public.owns_creator(uuid) from public;
grant execute on function public.is_admin(), public.is_active_user(), public.owns_creator(uuid)
  to anon, authenticated;

------------------------------------------------------------------------------
-- New account -> profile row
------------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  name text := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')), '');
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(name, 80));
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

------------------------------------------------------------------------------
-- Row Level Security
------------------------------------------------------------------------------

alter table public.cities enable row level security;
alter table public.categories enable row level security;
alter table public.profiles enable row level security;
alter table public.user_interests enable row level security;
alter table public.creator_profiles enable row level security;
alter table public.reserved_slugs enable row level security;

-- Cities and categories: everyone reads active rows; admins manage.
create policy "cities: read active" on public.cities
  for select to anon, authenticated using (is_active or public.is_admin());
create policy "cities: admin write" on public.cities
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "categories: read active" on public.categories
  for select to anon, authenticated using (is_active or public.is_admin());
create policy "categories: admin write" on public.categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Reserved slugs: readable so forms can warn early; admin-managed.
create policy "reserved_slugs: read" on public.reserved_slugs
  for select to anon, authenticated using (true);
create policy "reserved_slugs: admin write" on public.reserved_slugs
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Profiles: you read and edit your own; admins read all. Public display of names
-- comes later through views that expose only name and avatar.
create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "profiles: update own" on public.profiles
  for update to authenticated
  using (id = auth.uid() and public.is_active_user())
  with check (id = auth.uid());
create policy "profiles: admin update" on public.profiles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Column-level protection: users may only change these columns on their own row.
-- is_admin and status can only be changed by an admin (via the admin policy and
-- the service role); see the guard trigger below.
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (full_name, avatar_path, city_id, onboarded_at) on public.profiles to authenticated;

-- Runs as the caller (not security definer) so current_user is the API role.
-- Database owners (SQL editor, migrations) and the service role are not restricted;
-- that is how the first admin is provisioned (docs/DATABASE.md section 8).
create or replace function public.guard_profile_privileges()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.is_admin is distinct from old.is_admin or new.status is distinct from old.status)
     and current_user in ('anon', 'authenticated')
     and not public.is_admin() then
    raise exception 'Not allowed to change admin or status fields' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger profiles_guard_privileges before update on public.profiles
  for each row execute function public.guard_profile_privileges();

-- Interests: private to the owner.
create policy "user_interests: own" on public.user_interests
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.is_active_user());

-- Creator profiles: public sees published; owners see and edit their own; admins all.
create policy "creator_profiles: read published" on public.creator_profiles
  for select to anon, authenticated
  using (status = 'published' and deleted_at is null);
create policy "creator_profiles: read own" on public.creator_profiles
  for select to authenticated using (owner_id = auth.uid() or public.is_admin());
create policy "creator_profiles: create own" on public.creator_profiles
  for insert to authenticated
  with check (owner_id = auth.uid() and public.is_active_user() and status = 'draft');
create policy "creator_profiles: update own" on public.creator_profiles
  for update to authenticated
  using (owner_id = auth.uid() and public.is_active_user() and status <> 'suspended')
  with check (owner_id = auth.uid() and status in ('draft', 'published'));
create policy "creator_profiles: admin update" on public.creator_profiles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

revoke delete on public.creator_profiles from anon, authenticated;

------------------------------------------------------------------------------
-- Rate limiting (internal; only the server's service role may call it)
------------------------------------------------------------------------------

create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (key, window_start)
);
alter table public.rate_limits enable row level security;
-- No policies: anon/authenticated cannot touch it.
revoke all on public.rate_limits from anon, authenticated;

-- Records one hit for `bucket` and returns true if the caller is still within
-- `max_hits` per `window_seconds`. Fixed windows; good enough for abuse control.
create or replace function public.rate_limit_hit(bucket text, max_hits integer, window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  win timestamptz := to_timestamp(floor(extract(epoch from now()) / window_seconds) * window_seconds);
  current_hits integer;
begin
  insert into public.rate_limits as r (key, window_start, hits)
  values (bucket, win, 1)
  on conflict (key, window_start) do update set hits = r.hits + 1
  returning hits into current_hits;

  -- Opportunistic cleanup of old windows.
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;

  return current_hits <= max_hits;
end;
$$;

revoke execute on function public.rate_limit_hit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, integer, integer) to service_role;
