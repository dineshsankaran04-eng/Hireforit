-- Milestone 3: creator ecosystem.
-- Creator details, categories, portfolio, services, packages and package-planner options.
-- Images live in Cloudflare R2; rows here store only object keys and sizes.

------------------------------------------------------------------------------
-- Creator profile details
------------------------------------------------------------------------------

alter table public.creator_profiles
  add column avatar_path text check (avatar_path is null or char_length(avatar_path) <= 200),
  add column bio text check (bio is null or char_length(bio) <= 1000),
  add column contact_phone text check (contact_phone is null or contact_phone ~ '^\+[1-9][0-9]{9,14}$'),
  add column whatsapp_phone text check (whatsapp_phone is null or whatsapp_phone ~ '^\+[1-9][0-9]{9,14}$'),
  add column starting_price_inr integer check (starting_price_inr is null or starting_price_inr between 0 and 10000000),
  add column specialties text[] not null default '{}'
    check (cardinality(specialties) <= 10 and array_position(specialties, null) is null),
  add column search_vector tsvector;

create index creator_profiles_search_idx on public.creator_profiles using gin (search_vector);
create index creator_profiles_price_idx on public.creator_profiles (starting_price_inr);

create table public.creator_categories (
  creator_id uuid not null references public.creator_profiles (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (creator_id, category_id)
);
create index creator_categories_category_idx on public.creator_categories (category_id);

------------------------------------------------------------------------------
-- Portfolio
------------------------------------------------------------------------------

create table public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.creator_profiles (id) on delete cascade,
  image_path text not null check (char_length(image_path) <= 200),
  thumb_path text not null check (char_length(thumb_path) <= 200),
  width integer not null check (width between 1 and 10000),
  height integer not null check (height between 1 and 10000),
  caption text check (caption is null or char_length(caption) <= 200),
  sort_order integer not null default 0,
  -- published: visible; hidden/removed: set by admins only (moderation).
  status text not null default 'published' check (status in ('published', 'hidden', 'removed')),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index portfolio_items_creator_idx on public.portfolio_items (creator_id, sort_order);
create index portfolio_items_feed_idx on public.portfolio_items (status, created_at desc, id);
create trigger portfolio_items_updated_at before update on public.portfolio_items
  for each row execute function public.set_updated_at();

------------------------------------------------------------------------------
-- Services, packages, planner options
------------------------------------------------------------------------------

create table public.services (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.creator_profiles (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 2 and 60),
  description text check (description is null or char_length(description) <= 2000),
  cover_path text check (cover_path is null or char_length(cover_path) <= 200),
  starting_price_inr integer not null check (starting_price_inr between 0 and 10000000),
  duration_minutes integer check (duration_minutes is null or duration_minutes between 15 and 20160),
  status text not null default 'draft' check (status in ('draft', 'published')),
  sort_order integer not null default 0,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index services_creator_slug_idx on public.services (creator_id, slug) where deleted_at is null;
create index services_creator_status_idx on public.services (creator_id, status);
create index services_search_idx on public.services
  using gin (to_tsvector('simple', name || ' ' || coalesce(description, '')));
create trigger services_updated_at before update on public.services
  for each row execute function public.set_updated_at();

create table public.packages (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 60),
  price_inr integer not null check (price_inr between 0 and 10000000),
  inclusions text[] not null default '{}'
    check (cardinality(inclusions) <= 20 and array_position(inclusions, null) is null),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index packages_service_idx on public.packages (service_id, sort_order);
create trigger packages_updated_at before update on public.packages
  for each row execute function public.set_updated_at();

create table public.package_options (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.packages (id) on delete cascade,
  -- duration: pick exactly one (e.g. "Half day", "Full day"); addon: pick any (e.g. "Highlight reel").
  kind text not null check (kind in ('duration', 'addon')),
  label text not null check (char_length(label) between 2 and 60),
  price_delta_inr integer not null default 0 check (price_delta_inr between 0 and 10000000),
  is_default boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index package_options_package_idx on public.package_options (package_id, sort_order);

create table public.service_portfolio_items (
  service_id uuid not null references public.services (id) on delete cascade,
  portfolio_item_id uuid not null references public.portfolio_items (id) on delete cascade,
  primary key (service_id, portfolio_item_id)
);
create index service_portfolio_items_item_idx on public.service_portfolio_items (portfolio_item_id);

------------------------------------------------------------------------------
-- Per-creator limits (abuse protection; the app checks first with friendlier messages)
------------------------------------------------------------------------------

create or replace function public.enforce_child_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
  max_rows integer := tg_argv[0]::integer;
begin
  if tg_table_name = 'portfolio_items' then
    select count(*) into n from public.portfolio_items where creator_id = new.creator_id and deleted_at is null;
  elsif tg_table_name = 'services' then
    select count(*) into n from public.services where creator_id = new.creator_id and deleted_at is null;
  elsif tg_table_name = 'packages' then
    select count(*) into n from public.packages where service_id = new.service_id;
  elsif tg_table_name = 'package_options' then
    select count(*) into n from public.package_options where package_id = new.package_id;
  elsif tg_table_name = 'creator_categories' then
    select count(*) into n from public.creator_categories where creator_id = new.creator_id;
  end if;
  if n >= max_rows then
    raise exception 'Limit reached (% max)', max_rows using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger portfolio_items_limit before insert on public.portfolio_items
  for each row execute function public.enforce_child_limit('60');
create trigger services_limit before insert on public.services
  for each row execute function public.enforce_child_limit('20');
create trigger packages_limit before insert on public.packages
  for each row execute function public.enforce_child_limit('5');
create trigger package_options_limit before insert on public.package_options
  for each row execute function public.enforce_child_limit('12');
create trigger creator_categories_limit before insert on public.creator_categories
  for each row execute function public.enforce_child_limit('5');

------------------------------------------------------------------------------
-- Ownership and visibility helpers (security definer, fixed search_path)
------------------------------------------------------------------------------

-- A creator page anyone may see.
create or replace function public.creator_is_public(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.creator_profiles c
    where c.id = target and c.status = 'published' and c.deleted_at is null
  );
$$;

create or replace function public.owns_service(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.services s join public.creator_profiles c on c.id = s.creator_id
    where s.id = target and c.owner_id = auth.uid()
  );
$$;

create or replace function public.service_is_public(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.services s join public.creator_profiles c on c.id = s.creator_id
    where s.id = target and s.status = 'published' and s.deleted_at is null
      and c.status = 'published' and c.deleted_at is null
  );
$$;

create or replace function public.package_service(target uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select p.service_id from public.packages p where p.id = target;
$$;

-- A service may only link images from the same creator.
create or replace function public.same_creator(service uuid, item uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.services s join public.portfolio_items i on i.creator_id = s.creator_id
    where s.id = service and i.id = item
  );
$$;

revoke execute on function public.creator_is_public(uuid), public.owns_service(uuid),
  public.service_is_public(uuid), public.package_service(uuid), public.same_creator(uuid, uuid) from public;
grant execute on function public.creator_is_public(uuid), public.owns_service(uuid),
  public.service_is_public(uuid), public.package_service(uuid), public.same_creator(uuid, uuid)
  to anon, authenticated;

------------------------------------------------------------------------------
-- Search vector (name, bio, specialties, city, category names)
------------------------------------------------------------------------------

create or replace function public.creator_search_document(target uuid)
returns tsvector
language sql
stable
security definer
set search_path = ''
as $$
  select
    setweight(to_tsvector('simple', extensions.unaccent(coalesce(c.display_name, ''))), 'A') ||
    setweight(to_tsvector('simple', extensions.unaccent(coalesce((
      select string_agg(cat.name, ' ') from public.creator_categories cc
      join public.categories cat on cat.id = cc.category_id where cc.creator_id = c.id), ''))), 'A') ||
    setweight(to_tsvector('simple', extensions.unaccent(array_to_string(c.specialties, ' '))), 'B') ||
    setweight(to_tsvector('simple', extensions.unaccent(coalesce(ci.name, ''))), 'B') ||
    setweight(to_tsvector('simple', extensions.unaccent(coalesce(c.bio, ''))), 'C')
  from public.creator_profiles c
  left join public.cities ci on ci.id = c.city_id
  where c.id = target;
$$;
revoke execute on function public.creator_search_document(uuid) from public, anon, authenticated;

create or replace function public.creator_profiles_search_refresh()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.creator_profiles
    set search_vector = public.creator_search_document(new.id)
    where id = new.id
      and search_vector is distinct from public.creator_search_document(new.id);
  return null;
end;
$$;

create trigger creator_profiles_search after insert or update of display_name, bio, specialties, city_id
  on public.creator_profiles for each row execute function public.creator_profiles_search_refresh();

create or replace function public.creator_categories_search_refresh()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target uuid := coalesce(new.creator_id, old.creator_id);
begin
  update public.creator_profiles set search_vector = public.creator_search_document(target) where id = target;
  return null;
end;
$$;

create trigger creator_categories_search after insert or delete on public.creator_categories
  for each row execute function public.creator_categories_search_refresh();

------------------------------------------------------------------------------
-- Publishing: a profile goes live only when its required parts are complete
------------------------------------------------------------------------------

-- Returns the missing requirements (empty when ready). Also used by the app's checklist.
create or replace function public.creator_publish_gaps(target uuid)
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select array_remove(array[
    case when c.avatar_path is null then 'photo' end,
    case when char_length(coalesce(c.bio, '')) < 20 then 'intro' end,
    case when c.city_id is null then 'city' end,
    case when c.contact_phone is null and c.whatsapp_phone is null then 'contact' end,
    case when c.starting_price_inr is null then 'price' end,
    case when not exists (select 1 from public.creator_categories cc where cc.creator_id = c.id)
      then 'category' end,
    case when (select count(*) from public.portfolio_items i
               where i.creator_id = c.id and i.deleted_at is null and i.status = 'published') < 3
      then 'portfolio' end,
    case when not exists (select 1 from public.services s
               where s.creator_id = c.id and s.deleted_at is null and s.status = 'published')
      then 'service' end
  ], null)
  from public.creator_profiles c
  where c.id = target and (c.owner_id = auth.uid() or public.is_admin() or auth.uid() is null);
$$;
revoke execute on function public.creator_publish_gaps(uuid) from public, anon;
grant execute on function public.creator_publish_gaps(uuid) to authenticated;

create or replace function public.check_creator_publish()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  gaps text[];
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    select array_remove(array[
      case when new.avatar_path is null then 'photo' end,
      case when char_length(coalesce(new.bio, '')) < 20 then 'intro' end,
      case when new.city_id is null then 'city' end,
      case when new.contact_phone is null and new.whatsapp_phone is null then 'contact' end,
      case when new.starting_price_inr is null then 'price' end,
      case when not exists (select 1 from public.creator_categories cc where cc.creator_id = new.id)
        then 'category' end,
      case when (select count(*) from public.portfolio_items i
                 where i.creator_id = new.id and i.deleted_at is null and i.status = 'published') < 3
        then 'portfolio' end,
      case when not exists (select 1 from public.services s
                 where s.creator_id = new.id and s.deleted_at is null and s.status = 'published')
        then 'service' end
    ], null) into gaps;
    if cardinality(gaps) > 0 then
      raise exception 'Profile is not ready to publish: %', array_to_string(gaps, ', ') using errcode = '23514';
    end if;
    new.published_at := coalesce(new.published_at, now());
  end if;
  return new;
end;
$$;

create trigger creator_profiles_publish_check before insert or update of status on public.creator_profiles
  for each row execute function public.check_creator_publish();

------------------------------------------------------------------------------
-- Row Level Security
------------------------------------------------------------------------------

alter table public.creator_categories enable row level security;
alter table public.portfolio_items enable row level security;
alter table public.services enable row level security;
alter table public.packages enable row level security;
alter table public.package_options enable row level security;
alter table public.service_portfolio_items enable row level security;

-- Creator categories
create policy "creator_categories: read" on public.creator_categories
  for select to anon, authenticated
  using (public.creator_is_public(creator_id) or public.owns_creator(creator_id) or public.is_admin());
create policy "creator_categories: owner add" on public.creator_categories
  for insert to authenticated
  with check (public.owns_creator(creator_id) and public.is_active_user());
create policy "creator_categories: owner remove" on public.creator_categories
  for delete to authenticated
  using (public.owns_creator(creator_id) and public.is_active_user());

-- Portfolio: owners add and edit their own; only admins hide or remove.
create policy "portfolio_items: read public" on public.portfolio_items
  for select to anon, authenticated
  using (status = 'published' and deleted_at is null and public.creator_is_public(creator_id));
create policy "portfolio_items: read own" on public.portfolio_items
  for select to authenticated using (public.owns_creator(creator_id) or public.is_admin());
create policy "portfolio_items: owner add" on public.portfolio_items
  for insert to authenticated
  with check (public.owns_creator(creator_id) and public.is_active_user() and status = 'published'
    and deleted_at is null);
create policy "portfolio_items: owner edit" on public.portfolio_items
  for update to authenticated
  using (public.owns_creator(creator_id) and public.is_active_user() and status = 'published')
  with check (public.owns_creator(creator_id) and status = 'published');
create policy "portfolio_items: admin edit" on public.portfolio_items
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Services
create policy "services: read public" on public.services
  for select to anon, authenticated
  using (status = 'published' and deleted_at is null and public.creator_is_public(creator_id));
create policy "services: read own" on public.services
  for select to authenticated using (public.owns_creator(creator_id) or public.is_admin());
create policy "services: owner add" on public.services
  for insert to authenticated
  with check (public.owns_creator(creator_id) and public.is_active_user() and deleted_at is null);
create policy "services: owner edit" on public.services
  for update to authenticated
  using (public.owns_creator(creator_id) and public.is_active_user() and deleted_at is null)
  with check (public.owns_creator(creator_id));

-- Packages
create policy "packages: read" on public.packages
  for select to anon, authenticated
  using (public.service_is_public(service_id) or public.owns_service(service_id) or public.is_admin());
create policy "packages: owner write" on public.packages
  for all to authenticated
  using (public.owns_service(service_id) and public.is_active_user())
  with check (public.owns_service(service_id) and public.is_active_user());

-- Package options
create policy "package_options: read" on public.package_options
  for select to anon, authenticated
  using (public.service_is_public(public.package_service(package_id))
    or public.owns_service(public.package_service(package_id)) or public.is_admin());
create policy "package_options: owner write" on public.package_options
  for all to authenticated
  using (public.owns_service(public.package_service(package_id)) and public.is_active_user())
  with check (public.owns_service(public.package_service(package_id)) and public.is_active_user());

-- Service ↔ portfolio links
create policy "service_portfolio_items: read" on public.service_portfolio_items
  for select to anon, authenticated
  using (public.service_is_public(service_id) or public.owns_service(service_id) or public.is_admin());
create policy "service_portfolio_items: owner write" on public.service_portfolio_items
  for all to authenticated
  using (public.owns_service(service_id) and public.is_active_user())
  with check (public.owns_service(service_id) and public.is_active_user()
    and public.same_creator(service_id, portfolio_item_id));

------------------------------------------------------------------------------
-- Grants (hosted projects have no defaults; see 20261206100000_explicit_grants.sql)
------------------------------------------------------------------------------

revoke all on public.creator_categories, public.portfolio_items, public.services, public.packages,
  public.package_options, public.service_portfolio_items from anon, authenticated;

grant select on public.creator_categories, public.portfolio_items, public.services, public.packages,
  public.package_options, public.service_portfolio_items to anon, authenticated;
grant insert, delete on public.creator_categories, public.service_portfolio_items to authenticated;
grant insert, update, delete on public.packages, public.package_options to authenticated;
-- Soft delete only (deleted_at) for portfolio items and services.
grant insert, update on public.portfolio_items, public.services to authenticated;

-- creator_profiles gained columns; the earlier grant covers whole-table update for owners.
-- search_vector and published_at are maintained by triggers, so block direct writes to them.
revoke update on public.creator_profiles from authenticated;
grant update (display_name, slug, city_id, status, avatar_path, bio, contact_phone, whatsapp_phone,
  starting_price_inr, specialties) on public.creator_profiles to authenticated;

grant all on public.creator_categories, public.portfolio_items, public.services, public.packages,
  public.package_options, public.service_portfolio_items to service_role;
