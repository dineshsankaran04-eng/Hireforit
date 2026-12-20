-- Unclaimed listings: creators listed from public business information before they join.
-- A listing shows only a name, categories, area, a starting price seen on the source page and a
-- link to the creator's own public page. No photos and no phone numbers are copied.
-- The creator can claim it (it becomes theirs) or ask for it to be removed (an admin suspends it).
-- Each listing is owned by a placeholder account (<slug>@unclaimed.invalid) that cannot sign in.

------------------------------------------------------------------------------
-- 1. Listing columns
------------------------------------------------------------------------------

alter table public.creator_profiles
  add column is_unclaimed boolean not null default false,
  add column public_url text check (public_url is null or (public_url ~ '^https://[^\s]+$' and char_length(public_url) <= 300)),
  add column source_name text check (source_name is null or char_length(source_name) between 2 and 60),
  add column source_checked_on date,
  add constraint creator_profiles_unclaimed_link check (not is_unclaimed or public_url is not null);

-- Column-level read access (RULE in 20261215100000_customer_discovery.sql). Owners can't write these.
grant select (is_unclaimed, public_url, source_name, source_checked_on)
  on public.creator_profiles to anon, authenticated;

-- An unclaimed listing has no photos, services or phone, so it skips the publish checklist.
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
    if new.is_unclaimed then
      if new.city_id is null then
        raise exception 'Listing is not ready to publish: city' using errcode = '23514';
      end if;
      new.published_at := coalesce(new.published_at, now());
      return new;
    end if;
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

------------------------------------------------------------------------------
-- 2. Search: say which results are unclaimed, and rank them after real members
------------------------------------------------------------------------------

drop function public.search_creators(text, boolean, text[], text, integer, integer, text, text, integer, integer);

create function public.search_creators(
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
  is_unclaimed boolean,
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
    m.is_unclaimed,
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
    m.is_unclaimed asc, m.popularity desc, m.published_at desc, m.id
  limit least(greatest(coalesce(page_size, 12), 1), 48)
  offset least(greatest(coalesce(page_offset, 0), 0), 2000);
$$;

revoke execute on function
  public.search_creators(text, boolean, text[], text, integer, integer, text, text, integer, integer) from public;
grant execute on function
  public.search_creators(text, boolean, text[], text, integer, integer, text, text, integer, integer)
  to anon, authenticated, service_role;

------------------------------------------------------------------------------
-- 3. Claim and removal requests
------------------------------------------------------------------------------

create table public.listing_requests (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.creator_profiles (id) on delete cascade,
  kind text not null check (kind in ('claim', 'remove')),
  -- Set for claims (sign-in required): the account that will own the profile.
  requester_id uuid references public.profiles (id) on delete cascade,
  requester_name text not null check (char_length(requester_name) between 2 and 80),
  contact text not null check (char_length(contact) between 5 and 120),
  message text check (message is null or char_length(message) <= 1000),
  status text not null default 'open' check (status in ('open', 'done', 'rejected')),
  handled_at timestamptz,
  created_at timestamptz not null default now(),
  constraint listing_requests_claim_has_requester check (kind <> 'claim' or requester_id is not null)
);
create index listing_requests_open_idx on public.listing_requests (created_at desc) where status = 'open';

alter table public.listing_requests enable row level security;
-- No policies: reads and writes only through the functions below.
revoke all on public.listing_requests from anon, authenticated;
grant all on public.listing_requests to service_role;

-- Anyone can ask for an unclaimed listing to be removed; claiming needs a signed-in account.
create or replace function public.request_listing_change(
  target uuid, kind text, requester_name text, contact text, message text default null
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if kind not in ('claim', 'remove') then
    raise exception 'Unknown request' using errcode = '22023';
  end if;
  if kind = 'claim' and auth.uid() is null then
    raise exception 'Sign in to claim' using errcode = '42501';
  end if;
  if not exists (select 1 from public.creator_profiles c
                 where c.id = target and c.is_unclaimed and c.status = 'published' and c.deleted_at is null) then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  if kind = 'claim' and exists (select 1 from public.creator_profiles c where c.owner_id = auth.uid()) then
    raise exception 'Already a creator' using errcode = '23505';
  end if;
  insert into public.listing_requests (creator_id, kind, requester_id, requester_name, contact, message)
  values (target, kind, case when kind = 'claim' then auth.uid() end,
          left(trim(requester_name), 80), left(trim(contact), 120), nullif(left(trim(coalesce(message, '')), 1000), ''));
end;
$$;
revoke execute on function public.request_listing_change(uuid, text, text, text, text) from public;
grant execute on function public.request_listing_change(uuid, text, text, text, text) to anon, authenticated;

-- Open requests, newest first, for the founder (run in the SQL editor or from the admin area).
create or replace function public.admin_list_listing_requests(only_open boolean default true)
returns table (
  id uuid, kind text, creator_id uuid, creator_name text, creator_slug text,
  requester_id uuid, requester_name text, contact text, message text, status text, created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  return query
    select r.id, r.kind, c.id, c.display_name, c.slug, r.requester_id, r.requester_name, r.contact,
           r.message, r.status, r.created_at
    from public.listing_requests r join public.creator_profiles c on c.id = r.creator_id
    where not only_open or r.status = 'open'
    order by r.created_at desc
    limit 200;
end;
$$;

-- Hands an unclaimed listing to the person who claimed it, once the admin has checked it's them
-- (for example, a message from the business's own Instagram or the number on its public page).
-- The profile stays published; its new owner adds photos, services and contact numbers in Studio.
create or replace function public.admin_approve_claim(request uuid, note text default null)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r public.listing_requests;
  c public.creator_profiles;
begin
  perform public.require_admin();
  select * into r from public.listing_requests where id = request and kind = 'claim' and status = 'open' for update;
  if not found then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  select * into c from public.creator_profiles where id = r.creator_id and is_unclaimed for update;
  if not found then
    raise exception 'Listing already claimed' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.creator_profiles where owner_id = r.requester_id) then
    raise exception 'That account already has a creator profile' using errcode = '23505';
  end if;
  update public.creator_profiles
     set owner_id = r.requester_id, is_unclaimed = false
   where id = c.id;
  update public.listing_requests set status = 'done', handled_at = now() where id = r.id;
  update public.listing_requests set status = 'rejected', handled_at = now()
   where creator_id = c.id and kind = 'claim' and status = 'open';
  -- The placeholder account owned nothing else.
  delete from auth.users where id = c.owner_id and email like '%@unclaimed.invalid';
  perform public.write_audit('listing.claimed', 'creator', c.id,
    jsonb_build_object('owner_id', c.owner_id), jsonb_build_object('owner_id', r.requester_id), note);
end;
$$;

-- Closes a removal request: suspends the listing (hidden everywhere) and marks the request done.
create or replace function public.admin_remove_listing(request uuid, note text default null)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r public.listing_requests;
begin
  perform public.require_admin();
  select * into r from public.listing_requests where id = request and status = 'open' for update;
  if not found then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  update public.creator_profiles set status = 'suspended'
   where id = r.creator_id and is_unclaimed and status <> 'suspended';
  update public.listing_requests set status = 'done', handled_at = now()
   where creator_id = r.creator_id and status = 'open';
  perform public.write_audit('listing.removed', 'creator', r.creator_id, null, null, note);
end;
$$;

revoke execute on function public.admin_list_listing_requests(boolean), public.admin_approve_claim(uuid, text),
  public.admin_remove_listing(uuid, text) from public, anon;
grant execute on function public.admin_list_listing_requests(boolean), public.admin_approve_claim(uuid, text),
  public.admin_remove_listing(uuid, text) to authenticated;
