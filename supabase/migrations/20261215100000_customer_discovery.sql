-- Milestone 4: customer discovery.
-- Search, home sections, saved creators, the package planner ("My plans") and contact logging.
-- Prices in plans are always computed here, in the database, never taken from the browser.

------------------------------------------------------------------------------
-- 1. Contact numbers are no longer readable through the public API
------------------------------------------------------------------------------
-- Until now RLS let anyone read every column of a published creator, including phone
-- numbers, straight from the Data API. Numbers are now handed out only by
-- reveal_creator_contact / share_plan (signed in, logged), and the owner reads their own
-- through my_creator_contact. Pages learn only whether a number exists.

alter table public.creator_profiles
  add column has_contact_phone boolean generated always as (contact_phone is not null) stored,
  add column has_whatsapp boolean generated always as (whatsapp_phone is not null) stored,
  -- Saves (+3) and contact taps (+1). Maintained by triggers and functions below; not user-writable.
  add column popularity integer not null default 0;

create index creator_profiles_popular_idx on public.creator_profiles (popularity desc, published_at desc)
  where status = 'published' and deleted_at is null;
create index creator_profiles_published_price_idx on public.creator_profiles (starting_price_inr)
  where status = 'published' and deleted_at is null;

-- Column-level read access. RULE: when a later migration adds a column that pages may
-- read, add it to this grant too.
revoke select on public.creator_profiles from anon, authenticated;
grant select (id, owner_id, display_name, slug, city_id, status, published_at, deleted_at, created_at,
  updated_at, avatar_path, bio, starting_price_inr, specialties, has_contact_phone, has_whatsapp, popularity)
  on public.creator_profiles to anon, authenticated;

create or replace function public.my_creator_contact()
returns table (contact_phone text, whatsapp_phone text)
language sql
stable
security definer
set search_path = ''
as $$
  select c.contact_phone, c.whatsapp_phone from public.creator_profiles c where c.owner_id = auth.uid();
$$;
revoke execute on function public.my_creator_contact() from public, anon;
grant execute on function public.my_creator_contact() to authenticated;

------------------------------------------------------------------------------
-- 2. Contact log (call / WhatsApp / plan shared). A contact intent, never a booking.
------------------------------------------------------------------------------

create table public.contact_events (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.creator_profiles (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  channel text not null check (channel in ('call', 'whatsapp', 'plan_share')),
  plan_id uuid,
  created_at timestamptz not null default now()
);
create index contact_events_creator_idx on public.contact_events (creator_id, created_at);
create index contact_events_user_idx on public.contact_events (user_id);

alter table public.contact_events enable row level security;
-- Rows are written only by the functions below. Creators get aggregates in Milestone 7.
create policy "contact_events: admin read" on public.contact_events
  for select to authenticated using (public.is_admin());

revoke all on public.contact_events from anon, authenticated;
grant select on public.contact_events to authenticated;
grant all on public.contact_events to service_role;

-- Returns the number for one channel to a signed-in, active person and logs the tap.
-- Returns null when the creator has no number for that channel.
create or replace function public.reveal_creator_contact(target uuid, channel text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.creator_profiles;
  phone text;
begin
  if auth.uid() is null or not public.is_active_user() then
    raise exception 'Sign in to contact creators' using errcode = '42501';
  end if;
  if channel not in ('call', 'whatsapp') then
    raise exception 'Unknown channel' using errcode = '22023';
  end if;
  select * into c from public.creator_profiles p
    where p.id = target and p.status = 'published' and p.deleted_at is null;
  if not found then
    raise exception 'Creator not available' using errcode = 'P0002';
  end if;
  phone := case channel when 'call' then c.contact_phone else c.whatsapp_phone end;
  if phone is null then
    return null;
  end if;
  if c.owner_id <> auth.uid() then
    insert into public.contact_events (creator_id, user_id, channel) values (c.id, auth.uid(), channel);
    update public.creator_profiles set popularity = popularity + 1 where id = c.id;
  end if;
  return phone;
end;
$$;
revoke execute on function public.reveal_creator_contact(uuid, text) from public, anon;
grant execute on function public.reveal_creator_contact(uuid, text) to authenticated;

------------------------------------------------------------------------------
-- 3. Saved creators
------------------------------------------------------------------------------

create table public.saved_creators (
  user_id uuid not null references public.profiles (id) on delete cascade,
  creator_id uuid not null references public.creator_profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, creator_id)
);
create index saved_creators_creator_idx on public.saved_creators (creator_id);

alter table public.saved_creators enable row level security;
create policy "saved_creators: read own" on public.saved_creators
  for select to authenticated using (user_id = auth.uid());
create policy "saved_creators: add own" on public.saved_creators
  for insert to authenticated
  with check (user_id = auth.uid() and public.is_active_user() and public.creator_is_public(creator_id));
create policy "saved_creators: remove own" on public.saved_creators
  for delete to authenticated using (user_id = auth.uid());

revoke all on public.saved_creators from anon, authenticated;
grant select, insert, delete on public.saved_creators to authenticated;
grant all on public.saved_creators to service_role;

create or replace function public.saved_creators_after_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if (select count(*) from public.saved_creators where user_id = new.user_id) > 500 then
      raise exception 'You can save up to 500 creators' using errcode = '23514';
    end if;
    update public.creator_profiles set popularity = popularity + 3 where id = new.creator_id;
  else
    update public.creator_profiles set popularity = greatest(popularity - 3, 0) where id = old.creator_id;
  end if;
  return null;
end;
$$;
create trigger saved_creators_change after insert or delete on public.saved_creators
  for each row execute function public.saved_creators_after_change();

------------------------------------------------------------------------------
-- 4. Saved plans (package planner, decision D4)
------------------------------------------------------------------------------

create table public.saved_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  -- Filled by the trigger from package_id; kept if the package is later deleted.
  creator_id uuid references public.creator_profiles (id) on delete set null,
  service_id uuid references public.services (id) on delete set null,
  package_id uuid references public.packages (id) on delete set null,
  option_ids uuid[] not null default '{}' check (cardinality(option_ids) <= 12),
  event_date date,
  city_id uuid references public.cities (id) on delete set null,
  notes text check (notes is null or char_length(notes) <= 1000),
  -- Computed by the trigger; never accepted from the browser.
  estimated_total_inr integer not null default 0,
  -- Names and prices at the time of planning, so My plans still reads well if the creator edits later.
  snapshot jsonb not null default '{}',
  shared_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index saved_plans_user_idx on public.saved_plans (user_id, created_at desc);

create trigger saved_plans_updated_at before update on public.saved_plans
  for each row execute function public.set_updated_at();

-- Validates the choice against the live package and computes the estimate.
create or replace function public.saved_plans_prepare()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  pkg record;
  picked uuid[];
  durations integer;
  default_duration uuid;
begin
  if tg_op = 'INSERT' then
    if (select count(*) from public.saved_plans where user_id = new.user_id) >= 100 then
      raise exception 'You can keep up to 100 plans. Delete an old plan first.' using errcode = '23514';
    end if;
  end if;

  if tg_op = 'UPDATE' then
    -- The package was deleted (foreign key set to null): keep the plan and its snapshot as they were.
    if new.package_id is null then
      return new;
    end if;
    -- Only notes, date, city or shared_at changed: keep the estimate made at planning time.
    if new.package_id = old.package_id and new.option_ids = old.option_ids then
      if new.event_date is distinct from old.event_date
         and new.event_date < (now() at time zone 'Asia/Kolkata')::date then
        raise exception 'Event date is in the past' using errcode = '22023';
      end if;
      -- creator_id / service_id are not writable through the API; they change only when a
      -- foreign key sets them to null, which must be allowed.
      new.estimated_total_inr := old.estimated_total_inr;
      new.snapshot := jsonb_set(old.snapshot, '{city}',
        coalesce(to_jsonb((select ci.name from public.cities ci where ci.id = new.city_id)), 'null'::jsonb));
      return new;
    end if;
  end if;

  if new.event_date is not null and (tg_op = 'INSERT' or new.event_date is distinct from old.event_date)
     and new.event_date < (now() at time zone 'Asia/Kolkata')::date then
    raise exception 'Event date is in the past' using errcode = '22023';
  end if;

  select p.id, p.name, p.price_inr, s.id as service_id, s.name as service_name, s.slug as service_slug,
         c.id as creator_id, c.display_name, c.slug as creator_slug
    into pkg
    from public.packages p
    join public.services s on s.id = p.service_id
    join public.creator_profiles c on c.id = s.creator_id
   where p.id = new.package_id
     and s.status = 'published' and s.deleted_at is null
     and c.status = 'published' and c.deleted_at is null;
  if not found then
    raise exception 'This package is no longer available' using errcode = 'P0002';
  end if;

  picked := array(select distinct unnest(coalesce(new.option_ids, '{}')));
  if (select count(*) from public.package_options o where o.id = any(picked) and o.package_id = pkg.id)
     <> cardinality(picked) then
    raise exception 'Some options are not part of this package' using errcode = '22023';
  end if;

  select count(*) into durations from public.package_options o
   where o.id = any(picked) and o.kind = 'duration';
  if durations > 1 then
    raise exception 'Pick one duration' using errcode = '22023';
  end if;
  if durations = 0 then
    select o.id into default_duration from public.package_options o
     where o.package_id = pkg.id and o.kind = 'duration'
     order by o.is_default desc, o.sort_order, o.created_at limit 1;
    if default_duration is not null then
      picked := picked || default_duration;
    end if;
  end if;

  new.option_ids := picked;
  new.creator_id := pkg.creator_id;
  new.service_id := pkg.service_id;
  new.estimated_total_inr := pkg.price_inr + coalesce((
    select sum(o.price_delta_inr) from public.package_options o where o.id = any(picked)), 0);
  new.snapshot := jsonb_build_object(
    'creator', jsonb_build_object('name', pkg.display_name, 'slug', pkg.creator_slug),
    'service', jsonb_build_object('name', pkg.service_name, 'slug', pkg.service_slug),
    'package', jsonb_build_object('name', pkg.name, 'price', pkg.price_inr),
    'city', (select ci.name from public.cities ci where ci.id = new.city_id),
    'options', coalesce((
      select jsonb_agg(jsonb_build_object('label', o.label, 'kind', o.kind, 'price', o.price_delta_inr)
                       order by o.kind desc, o.sort_order, o.created_at)
        from public.package_options o where o.id = any(picked)), '[]'::jsonb));
  return new;
end;
$$;

create trigger saved_plans_prepare before insert or update on public.saved_plans
  for each row execute function public.saved_plans_prepare();

alter table public.saved_plans enable row level security;
create policy "saved_plans: read own" on public.saved_plans
  for select to authenticated using (user_id = auth.uid());
create policy "saved_plans: add own" on public.saved_plans
  for insert to authenticated with check (user_id = auth.uid() and public.is_active_user());
create policy "saved_plans: edit own" on public.saved_plans
  for update to authenticated using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.is_active_user());
create policy "saved_plans: delete own" on public.saved_plans
  for delete to authenticated using (user_id = auth.uid());

revoke all on public.saved_plans from anon, authenticated;
grant select, delete on public.saved_plans to authenticated;
grant insert (id, user_id, package_id, option_ids, event_date, city_id, notes) on public.saved_plans to authenticated;
grant update (package_id, option_ids, event_date, city_id, notes) on public.saved_plans to authenticated;
grant all on public.saved_plans to service_role;

-- Marks a plan as shared, logs it as a contact intent and returns the creator's WhatsApp
-- number (null when the creator has none).
create or replace function public.share_plan(target uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  plan public.saved_plans;
  c public.creator_profiles;
begin
  if auth.uid() is null or not public.is_active_user() then
    raise exception 'Sign in to share a plan' using errcode = '42501';
  end if;
  select * into plan from public.saved_plans p where p.id = target and p.user_id = auth.uid();
  if not found then
    raise exception 'Plan not found' using errcode = 'P0002';
  end if;
  select * into c from public.creator_profiles p
    where p.id = plan.creator_id and p.status = 'published' and p.deleted_at is null;
  if not found then
    raise exception 'Creator not available' using errcode = 'P0002';
  end if;
  if c.whatsapp_phone is null then
    return null;
  end if;
  update public.saved_plans set shared_at = now() where id = plan.id;
  if c.owner_id <> auth.uid() then
    insert into public.contact_events (creator_id, user_id, channel, plan_id)
      values (c.id, auth.uid(), 'plan_share', plan.id);
    update public.creator_profiles set popularity = popularity + 1 where id = c.id;
  end if;
  return c.whatsapp_phone;
end;
$$;
revoke execute on function public.share_plan(uuid) from public, anon;
grant execute on function public.share_plan(uuid) to authenticated;

------------------------------------------------------------------------------
-- 5. Search document now includes published service names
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
    setweight(to_tsvector('simple', extensions.unaccent(coalesce((
      select string_agg(s.name, ' ') from public.services s
      where s.creator_id = c.id and s.status = 'published' and s.deleted_at is null), ''))), 'B') ||
    setweight(to_tsvector('simple', extensions.unaccent(coalesce(c.bio, ''))), 'C')
  from public.creator_profiles c
  left join public.cities ci on ci.id = c.city_id
  where c.id = target;
$$;
revoke execute on function public.creator_search_document(uuid) from public, anon, authenticated;

create or replace function public.services_search_refresh()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target uuid := coalesce(new.creator_id, old.creator_id);
begin
  update public.creator_profiles set search_vector = public.creator_search_document(target)
   where id = target and search_vector is distinct from public.creator_search_document(target);
  return null;
end;
$$;

create trigger services_search after insert or delete or update of name, status, deleted_at
  on public.services for each row execute function public.services_search_refresh();

update public.creator_profiles set search_vector = public.creator_search_document(id);

------------------------------------------------------------------------------
-- 6. Search and home sections
------------------------------------------------------------------------------

-- Builds a prefix query from free text: "wedding photo chennai" -> 'wedding':* & 'photo':* & 'chennai':*
-- match_all = false joins the words with | instead (used as a fallback when nothing matches all).
create or replace function public.search_query(q text, match_all boolean default true)
returns tsquery
language sql
stable
set search_path = ''
as $$
  select case when count(*) = 0 then null else to_tsquery('simple',
    string_agg(quote_literal(t) || ':*', case when match_all then ' & ' else ' | ' end)) end
  from (
    select t from regexp_split_to_table(lower(extensions.unaccent('extensions.unaccent', coalesce(q, ''))),
                                        '[^[:alnum:]]+') as t
    where t <> '' limit 8
  ) words;
$$;

-- One result row per published creator card. Security definer with explicit "published"
-- filters, so it can sort by popularity and never exposes phone numbers.
create or replace function public.search_creators(
  q text default null,
  match_all boolean default true,
  category_slugs text[] default null,
  city_slug text default null,
  min_price integer default null,
  max_price integer default null,
  specialty text default null,
  sort text default 'relevance',
  page_size integer default 12,
  page_offset integer default 0
)
returns table (
  id uuid,
  slug text,
  display_name text,
  avatar_path text,
  city_name text,
  starting_price_inr integer,
  categories text[],
  specialties text[],
  cover_path text,
  cover_width integer,
  cover_height integer,
  total_count bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  with query as (select public.search_query(q, match_all) as tsq),
  matches as (
    select c.*, ci.name as city_name,
           case when query.tsq is null then 0 else ts_rank(c.search_vector, query.tsq) end as rank
    from public.creator_profiles c
    cross join query
    left join public.cities ci on ci.id = c.city_id
    where c.status = 'published' and c.deleted_at is null
      and (query.tsq is null or c.search_vector @@ query.tsq)
      and (category_slugs is null or cardinality(category_slugs) = 0 or exists (
        select 1 from public.creator_categories cc join public.categories cat on cat.id = cc.category_id
        where cc.creator_id = c.id and cat.slug = any(category_slugs)))
      and (city_slug is null or ci.slug = city_slug)
      and (min_price is null or c.starting_price_inr >= min_price)
      and (max_price is null or c.starting_price_inr <= max_price)
      and (specialty is null or exists (
        select 1 from unnest(c.specialties) s where lower(s) = lower(specialty)))
  )
  select m.id, m.slug, m.display_name, m.avatar_path, m.city_name, m.starting_price_inr,
    array(select cat.name from public.creator_categories cc join public.categories cat on cat.id = cc.category_id
          where cc.creator_id = m.id order by cat.sort_order),
    m.specialties,
    cover.thumb_path, cover.width, cover.height,
    count(*) over ()
  from matches m
  left join lateral (
    select i.thumb_path, i.width, i.height from public.portfolio_items i
    where i.creator_id = m.id and i.status = 'published' and i.deleted_at is null
    order by i.sort_order, i.created_at limit 1
  ) cover on true
  order by
    case when sort = 'price_asc' then m.starting_price_inr end asc nulls last,
    case when sort = 'price_desc' then m.starting_price_inr end desc nulls last,
    case when sort = 'newest' then m.published_at end desc nulls last,
    case when sort = 'relevance' then m.rank end desc,
    m.popularity desc, m.published_at desc, m.id
  limit least(greatest(coalesce(page_size, 12), 1), 48)
  offset least(greatest(coalesce(page_offset, 0), 0), 2000);
$$;

-- Recent work from popular creators, at most two images per creator.
create or replace function public.popular_work(max_items integer default 12)
returns table (
  id uuid, thumb_path text, width integer, height integer, caption text,
  creator_slug text, creator_name text
)
language sql
stable
security definer
set search_path = ''
as $$
  select id, thumb_path, width, height, caption, creator_slug, creator_name from (
    select i.id, i.thumb_path, i.width, i.height, i.caption, c.slug as creator_slug,
           c.display_name as creator_name, c.popularity, c.published_at,
           row_number() over (partition by c.id order by i.sort_order, i.created_at) as n
    from public.portfolio_items i
    join public.creator_profiles c on c.id = i.creator_id
    where i.status = 'published' and i.deleted_at is null
      and c.status = 'published' and c.deleted_at is null
  ) ranked
  where n <= 2
  order by popularity desc, published_at desc, n
  limit least(greatest(coalesce(max_items, 12), 1), 48);
$$;

-- One service per creator, with a cover, from popular creators.
create or replace function public.featured_services(max_items integer default 8)
returns table (
  id uuid, name text, slug text, cover_path text, starting_price_inr integer,
  creator_slug text, creator_name text, city_name text
)
language sql
stable
security definer
set search_path = ''
as $$
  select id, name, slug, cover_path, starting_price_inr, creator_slug, creator_name, city_name from (
    select s.id, s.name, s.slug, s.cover_path, s.starting_price_inr, c.slug as creator_slug,
           c.display_name as creator_name, ci.name as city_name, c.popularity, c.published_at,
           row_number() over (partition by c.id order by s.sort_order, s.created_at) as n
    from public.services s
    join public.creator_profiles c on c.id = s.creator_id
    left join public.cities ci on ci.id = c.city_id
    where s.status = 'published' and s.deleted_at is null and s.cover_path is not null
      and c.status = 'published' and c.deleted_at is null
  ) ranked
  where n = 1
  order by popularity desc, published_at desc
  limit least(greatest(coalesce(max_items, 8), 1), 24);
$$;

-- Distinct specialties of published creators, for the search filter.
create or replace function public.popular_specialties(max_items integer default 30)
returns table (specialty text, creators bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select initcap(lower(s)), count(*) from public.creator_profiles c, unnest(c.specialties) s
  where c.status = 'published' and c.deleted_at is null
  group by initcap(lower(s))
  order by count(*) desc, 1
  limit least(greatest(coalesce(max_items, 30), 1), 100);
$$;

revoke execute on function public.search_query(text, boolean),
  public.search_creators(text, boolean, text[], text, integer, integer, text, text, integer, integer),
  public.popular_work(integer), public.featured_services(integer), public.popular_specialties(integer)
  from public;
grant execute on function public.search_query(text, boolean),
  public.search_creators(text, boolean, text[], text, integer, integer, text, text, integer, integer),
  public.popular_work(integer), public.featured_services(integer), public.popular_specialties(integer)
  to anon, authenticated, service_role;
