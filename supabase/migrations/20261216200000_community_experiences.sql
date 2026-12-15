-- Milestone 6: community experiences, reports and in-app notifications.
--
-- Customers share an experience about one creator (optionally one of their
-- services), with an optional rating and up to 6 photos. Experiences publish
-- immediately and are hidden automatically after 3 distinct reports (D7); an
-- admin reviews them in Milestone 7. They are never labelled "verified".
-- The tagged creator gets an in-app notification; so does the author when their
-- experience is hidden.
--
-- Grants are explicit: hosted projects have no default grants.

------------------------------------------------------------------------------
-- Tables
------------------------------------------------------------------------------

create table public.experiences (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  creator_id uuid not null references public.creator_profiles (id) on delete cascade,
  service_id uuid references public.services (id) on delete set null,
  title text not null check (char_length(title) between 3 and 100),
  body text not null check (char_length(body) between 20 and 2000),
  rating smallint check (rating is null or rating between 1 and 5),
  city_id uuid references public.cities (id) on delete set null,
  consent_at timestamptz not null,
  -- published: visible; hidden: auto-hidden by reports or by an admin; removed: by an admin.
  status text not null default 'published' check (status in ('published', 'hidden', 'removed')),
  report_count integer not null default 0,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index experiences_creator_idx on public.experiences (creator_id, created_at desc) where deleted_at is null;
create index experiences_author_idx on public.experiences (author_id, created_at desc) where deleted_at is null;
-- One live experience per person per creator, so ratings can't be stuffed (security review M1).
create unique index experiences_one_per_creator on public.experiences (author_id, creator_id) where deleted_at is null;
create trigger experiences_updated_at before update on public.experiences
  for each row execute function public.set_updated_at();

create table public.experience_photos (
  id uuid primary key default gen_random_uuid(),
  experience_id uuid not null references public.experiences (id) on delete cascade,
  image_path text not null,
  thumb_path text not null,
  width integer not null check (width between 1 and 10000),
  height integer not null check (height between 1 and 10000),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  -- Files live in the experience's own folder (same rule as creator images).
  constraint experience_photos_paths_owned check (
    image_path ~ ('^experiences/' || experience_id::text || '/[0-9a-f-]{36}-d\.(webp|jpg)$')
    and thumb_path ~ ('^experiences/' || experience_id::text || '/[0-9a-f-]{36}-t\.(webp|jpg)$')
  )
);
create index experience_photos_experience_idx on public.experience_photos (experience_id, sort_order);
create index experience_photos_feed_idx on public.experience_photos (created_at desc, id);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  -- Kept (anonymised) when the reporter deletes their account.
  reporter_id uuid references public.profiles (id) on delete set null,
  target_type text not null check (target_type in ('experience', 'experience_photo', 'portfolio_item', 'creator')),
  target_id uuid not null,
  reason text not null check (reason in ('spam', 'fake', 'offensive', 'privacy', 'other')),
  details text check (details is null or char_length(details) <= 500),
  status text not null default 'open' check (status in ('open', 'actioned', 'dismissed')),
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (reporter_id, target_type, target_id)
);
create index reports_open_idx on public.reports (status, created_at desc);
create index reports_target_idx on public.reports (target_type, target_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('experience_tagged', 'experience_hidden')),
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_unread_idx on public.notifications (user_id) where read_at is null;

------------------------------------------------------------------------------
-- Helpers (security definer, fixed search_path)
------------------------------------------------------------------------------

-- Published, not deleted, about a public creator.
create or replace function public.experience_is_public(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.experiences e
    join public.creator_profiles c on c.id = e.creator_id
    where e.id = target and e.status = 'published' and e.deleted_at is null
      and c.status = 'published' and c.deleted_at is null
  );
$$;

create or replace function public.owns_experience(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.experiences e
    where e.id = target and e.author_id = auth.uid() and e.deleted_at is null
  );
$$;

-- "Asha Kumar" -> "Asha K." Customers are never shown in full on public pages.
create or replace function public.public_author_name(full_name text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when coalesce(trim(full_name), '') = '' then 'HireForIt member'
    when position(' ' in trim(full_name)) = 0 then trim(full_name)
    else split_part(trim(full_name), ' ', 1) || ' '
      || upper(left(split_part(trim(full_name), ' ', array_length(regexp_split_to_array(trim(full_name), '\s+'), 1)), 1)) || '.'
  end;
$$;

revoke execute on function public.experience_is_public(uuid), public.owns_experience(uuid),
  public.public_author_name(text) from public;
grant execute on function public.experience_is_public(uuid), public.owns_experience(uuid),
  public.public_author_name(text) to anon, authenticated, service_role;

------------------------------------------------------------------------------
-- Rules (triggers)
------------------------------------------------------------------------------

-- Insert: the author is the caller, the creator is public and isn't the author's
-- own profile, the service (if any) is a published service of that creator, and
-- new experiences always start published with no reports.
-- Update: the service is re-checked when it changes.
-- Runs as the caller, so the reads below see only what the caller may see.
create or replace function public.experiences_prepare()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    -- Signed-in callers are always the author (the column isn't writable from the API).
    new.author_id := coalesce(auth.uid(), new.author_id);
    if new.author_id is null then
      raise exception 'Not signed in' using errcode = '42501';
    end if;
    if not public.creator_is_public(new.creator_id) then
      raise exception 'Creator not available' using errcode = 'P0002';
    end if;
    if exists (select 1 from public.creator_profiles c where c.id = new.creator_id and c.owner_id = new.author_id) then
      raise exception 'You cannot share an experience about your own profile' using errcode = '42501';
    end if;
    new.status := 'published';
    new.report_count := 0;
    new.deleted_at := null;
  end if;

  if new.service_id is not null and (tg_op = 'INSERT' or new.service_id is distinct from old.service_id) then
    if not exists (
      select 1 from public.services s
      where s.id = new.service_id and s.creator_id = new.creator_id
        and s.status = 'published' and s.deleted_at is null
    ) then
      raise exception 'Service not available' using errcode = 'P0002';
    end if;
  end if;
  return new;
end;
$$;

create trigger experiences_prepare before insert or update on public.experiences
  for each row execute function public.experiences_prepare();

-- Tell the tagged creator.
create or replace function public.experiences_notify_creator()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.notifications (user_id, type, payload)
  select c.owner_id, 'experience_tagged',
         jsonb_build_object('experience_id', new.id, 'title', new.title)
  from public.creator_profiles c
  where c.id = new.creator_id;
  return new;
end;
$$;

create trigger experiences_notify_creator after insert on public.experiences
  for each row execute function public.experiences_notify_creator();

-- At most 6 photos per experience.
create or replace function public.experience_photos_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Ownership first, so others learn nothing from the limit below (RLS checks later).
  if auth.uid() is not null and not public.owns_experience(new.experience_id) then
    raise exception 'Not your experience' using errcode = '42501';
  end if;
  perform 1 from public.experiences where id = new.experience_id for update;
  if (select count(*) from public.experience_photos where experience_id = new.experience_id) >= 6 then
    raise exception 'An experience can have up to 6 photos' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger experience_photos_limit before insert on public.experience_photos
  for each row execute function public.experience_photos_limit();

revoke execute on function public.experiences_prepare(), public.experiences_notify_creator(),
  public.experience_photos_limit() from public, anon, authenticated;

------------------------------------------------------------------------------
-- Reporting (the only way to write a report)
------------------------------------------------------------------------------

-- Records one report per person per item. Returns false when this person had
-- already reported it. Experiences (and their photos) reported by 3 different
-- people are hidden and their author is told (D7).
create or replace function public.report_content(
  target_type text, target_id uuid, reason text, details text default null
)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  experience uuid;
  inserted integer;
  reporters integer;
begin
  if me is null or not public.is_active_user() then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if reason not in ('spam', 'fake', 'offensive', 'privacy', 'other') then
    raise exception 'Unknown reason' using errcode = '22023';
  end if;

  if target_type = 'experience' then
    experience := target_id;
  elsif target_type = 'experience_photo' then
    select p.experience_id into experience from public.experience_photos p where p.id = target_id;
  elsif target_type = 'portfolio_item' then
    if not exists (
      select 1 from public.portfolio_items i join public.creator_profiles c on c.id = i.creator_id
      where i.id = target_id and i.status = 'published' and i.deleted_at is null
        and c.status = 'published' and c.deleted_at is null and c.owner_id <> me
    ) then
      raise exception 'Not available' using errcode = 'P0002';
    end if;
  elsif target_type = 'creator' then
    if not exists (
      select 1 from public.creator_profiles c
      where c.id = target_id and c.status = 'published' and c.deleted_at is null and c.owner_id <> me
    ) then
      raise exception 'Not available' using errcode = 'P0002';
    end if;
  else
    raise exception 'Unknown target' using errcode = '22023';
  end if;

  if experience is not null or target_type in ('experience', 'experience_photo') then
    if experience is null or not public.experience_is_public(experience)
       or exists (select 1 from public.experiences e where e.id = experience and e.author_id = me) then
      raise exception 'Not available' using errcode = 'P0002';
    end if;
  end if;

  insert into public.reports (reporter_id, target_type, target_id, reason, details)
  values (me, target_type, target_id, reason, nullif(left(trim(coalesce(details, '')), 500), ''))
  on conflict on constraint reports_reporter_id_target_type_target_id_key do nothing;
  get diagnostics inserted = row_count;

  if inserted > 0 and experience is not null then
    select count(distinct r.reporter_id) into reporters
    from public.reports r
    where r.status = 'open' and r.reporter_id is not null and (
      (r.target_type = 'experience' and r.target_id = experience)
      or (r.target_type = 'experience_photo'
          and r.target_id in (select p.id from public.experience_photos p where p.experience_id = experience))
    );
    update public.experiences set report_count = reporters where id = experience;
    if reporters >= 3 then
      with hidden as (
        update public.experiences set status = 'hidden'
        where id = experience and status = 'published'
        returning id, author_id, title
      )
      insert into public.notifications (user_id, type, payload)
      select author_id, 'experience_hidden', jsonb_build_object('experience_id', id, 'title', title)
      from hidden;
    end if;
  end if;

  return inserted > 0;
end;
$$;

revoke execute on function public.report_content(text, uuid, text, text) from public, anon;
grant execute on function public.report_content(text, uuid, text, text) to authenticated, service_role;

------------------------------------------------------------------------------
-- Row Level Security and grants
------------------------------------------------------------------------------

alter table public.experiences enable row level security;
alter table public.experience_photos enable row level security;
alter table public.reports enable row level security;
alter table public.notifications enable row level security;

-- Experiences: anyone reads public ones; authors read and edit their own; admins read all.
create policy "experiences: read public or own" on public.experiences
  for select to anon, authenticated
  -- Own rows stay readable after a soft delete (Postgres checks the updated row
  -- against this policy); pages filter deleted_at themselves.
  using (public.experience_is_public(id) or author_id = auth.uid() or public.is_admin());
create policy "experiences: insert own" on public.experiences
  for insert to authenticated
  with check (author_id = auth.uid() and public.is_active_user());
create policy "experiences: update own" on public.experiences
  for update to authenticated
  using (author_id = auth.uid() and deleted_at is null and public.is_active_user())
  with check (author_id = auth.uid());

revoke all on public.experiences from anon, authenticated, service_role;
grant select on public.experiences to anon, authenticated;
grant insert (id, creator_id, service_id, title, body, rating, city_id, consent_at) on public.experiences to authenticated;
-- status and report_count are never writable from the API; deleting is a soft delete.
grant update (service_id, title, body, rating, city_id, deleted_at) on public.experiences to authenticated;
grant select, insert, update, delete on public.experiences to service_role;

-- Photos follow their experience.
create policy "experience photos: read with experience" on public.experience_photos
  for select to anon, authenticated
  using (public.experience_is_public(experience_id) or public.owns_experience(experience_id) or public.is_admin());
create policy "experience photos: add own" on public.experience_photos
  for insert to authenticated
  with check (public.owns_experience(experience_id) and public.is_active_user());
create policy "experience photos: remove own" on public.experience_photos
  for delete to authenticated
  using (public.owns_experience(experience_id) and public.is_active_user());

revoke all on public.experience_photos from anon, authenticated, service_role;
grant select on public.experience_photos to anon, authenticated;
grant insert (experience_id, image_path, thumb_path, width, height, sort_order) on public.experience_photos to authenticated;
grant delete on public.experience_photos to authenticated;
grant select, insert, update, delete on public.experience_photos to service_role;

-- Reports: written only through report_content(); people see their own; admins see all.
create policy "reports: read own" on public.reports
  for select to authenticated using (reporter_id = auth.uid() or public.is_admin());

revoke all on public.reports from anon, authenticated, service_role;
grant select on public.reports to authenticated;
grant select, insert, update, delete on public.reports to service_role;

-- Notifications: created by the database; people read theirs and mark them read.
create policy "notifications: read own" on public.notifications
  for select to authenticated using (user_id = auth.uid());
create policy "notifications: mark own read" on public.notifications
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

revoke all on public.notifications from anon, authenticated, service_role;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant select, insert, update, delete on public.notifications to service_role;

------------------------------------------------------------------------------
-- Public reads (cards and detail with the author's short name)
------------------------------------------------------------------------------

-- Public experiences, newest first: about one creator, or all of them.
create or replace function public.list_experiences(
  about_creator uuid default null, page_size integer default 12, page_offset integer default 0
)
returns table (
  id uuid, title text, body text, rating smallint, created_at timestamptz,
  author_name text, creator_slug text, creator_name text, service_name text,
  city_name text, cover_thumb_path text, photo_count integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select e.id, e.title, e.body, e.rating, e.created_at,
         public.public_author_name(p.full_name), c.slug, c.display_name, s.name, ci.name,
         (select ph.thumb_path from public.experience_photos ph
          where ph.experience_id = e.id order by ph.sort_order, ph.created_at limit 1),
         (select count(*)::integer from public.experience_photos ph where ph.experience_id = e.id)
  from public.experiences e
  join public.creator_profiles c on c.id = e.creator_id
  join public.profiles p on p.id = e.author_id
  left join public.services s on s.id = e.service_id and s.status = 'published' and s.deleted_at is null
  left join public.cities ci on ci.id = e.city_id
  where e.status = 'published' and e.deleted_at is null
    and c.status = 'published' and c.deleted_at is null
    and (about_creator is null or e.creator_id = about_creator)
  order by e.created_at desc, e.id desc
  limit least(greatest(coalesce(page_size, 12), 1), 50)
  offset greatest(coalesce(page_offset, 0), 0);
$$;

-- Count and average rating of a creator's public experiences.
create or replace function public.creator_experience_summary(target uuid)
returns table (experience_count integer, rating_count integer, average_rating numeric)
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer, count(e.rating)::integer, round(avg(e.rating), 1)
  from public.experiences e
  where e.creator_id = target and e.status = 'published' and e.deleted_at is null
    and public.creator_is_public(target);
$$;

-- One experience: public ones for everyone, plus the author's own in any state.
create or replace function public.experience_detail(target uuid)
returns table (
  id uuid, title text, body text, rating smallint, status text, created_at timestamptz,
  updated_at timestamptz, author_name text, is_mine boolean,
  creator_id uuid, creator_slug text, creator_name text, creator_avatar_path text,
  service_id uuid, service_name text, service_slug text, city_id uuid, city_name text, photos jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  select e.id, e.title, e.body, e.rating, e.status, e.created_at, e.updated_at,
         public.public_author_name(p.full_name), e.author_id = auth.uid(),
         c.id, c.slug, c.display_name, c.avatar_path,
         s.id, s.name, s.slug, ci.id, ci.name,
         coalesce((
           select jsonb_agg(jsonb_build_object(
                    'id', ph.id, 'image_path', ph.image_path, 'thumb_path', ph.thumb_path,
                    'width', ph.width, 'height', ph.height)
                  order by ph.sort_order, ph.created_at)
           from public.experience_photos ph where ph.experience_id = e.id
         ), '[]'::jsonb)
  from public.experiences e
  join public.creator_profiles c on c.id = e.creator_id
  join public.profiles p on p.id = e.author_id
  left join public.services s on s.id = e.service_id and s.status = 'published' and s.deleted_at is null
  left join public.cities ci on ci.id = e.city_id
  where e.id = target and e.deleted_at is null
    and (
      (e.status = 'published' and c.status = 'published' and c.deleted_at is null)
      or e.author_id = auth.uid()
    );
$$;

revoke execute on function public.list_experiences(uuid, integer, integer),
  public.creator_experience_summary(uuid), public.experience_detail(uuid) from public;
grant execute on function public.list_experiences(uuid, integer, integer),
  public.creator_experience_summary(uuid), public.experience_detail(uuid)
  to anon, authenticated, service_role;

------------------------------------------------------------------------------
-- Explore: portfolio images and experience photos in one feed
------------------------------------------------------------------------------

-- Every public image with its creator. Owned by the migration role and not
-- granted to API roles: only the security definer functions below read it.
create view public.explore_images as
  select i.id, 'portfolio'::text as kind, i.creator_id, i.image_path, i.thumb_path, i.width, i.height,
         i.caption, i.created_at, i.sort_order, null::uuid as experience_id, null::text as author_name
  from public.portfolio_items i
  join public.creator_profiles c on c.id = i.creator_id
  where i.status = 'published' and i.deleted_at is null
    and c.status = 'published' and c.deleted_at is null
  union all
  select ph.id, 'experience'::text, e.creator_id, ph.image_path, ph.thumb_path, ph.width, ph.height,
         e.title, ph.created_at, ph.sort_order, e.id, public.public_author_name(p.full_name)
  from public.experience_photos ph
  join public.experiences e on e.id = ph.experience_id
  join public.profiles p on p.id = e.author_id
  join public.creator_profiles c on c.id = e.creator_id
  where e.status = 'published' and e.deleted_at is null
    and c.status = 'published' and c.deleted_at is null;

revoke all on public.explore_images from public, anon, authenticated, service_role;

create or replace function public.explore_feed(
  category_slug text default null,
  before_created timestamptz default null,
  before_id uuid default null,
  page_size integer default 24
)
returns table (
  id uuid, kind text, thumb_path text, width integer, height integer, caption text,
  created_at timestamptz, creator_slug text, creator_name text
)
language sql
stable
security definer
set search_path = ''
as $$
  select x.id, x.kind, x.thumb_path, x.width, x.height, x.caption, x.created_at,
         c.slug, c.display_name
  from public.explore_images x
  join public.creator_profiles c on c.id = x.creator_id
  where (
      category_slug is null or exists (
        select 1 from public.creator_categories cc
        join public.categories cat on cat.id = cc.category_id
        where cc.creator_id = x.creator_id and cat.slug = category_slug and cat.is_active
      )
    )
    and (
      before_created is null or before_id is null
      or (x.created_at, x.id) < (before_created, before_id)
    )
  order by x.created_at desc, x.id desc
  limit least(greatest(coalesce(page_size, 24), 1), 48);
$$;

-- The detail now also says which experience a photo belongs to and who shared it.
drop function public.explore_item(uuid);
create function public.explore_item(item_id uuid)
returns table (
  id uuid, kind text, image_path text, thumb_path text, width integer, height integer,
  caption text, created_at timestamptz,
  creator_slug text, creator_name text, creator_avatar_path text, city_name text,
  category_slug text, category_name text, services jsonb,
  experience_id uuid, author_name text
)
language sql
stable
security definer
set search_path = ''
as $$
  select x.id, x.kind, x.image_path, x.thumb_path, x.width, x.height, x.caption, x.created_at,
         c.slug, c.display_name, c.avatar_path, ci.name,
         cat.slug, cat.name,
         case when x.kind = 'portfolio' then coalesce((
           select jsonb_agg(jsonb_build_object(
                    'name', s.name, 'slug', s.slug, 'starting_price_inr', s.starting_price_inr)
                  order by s.sort_order, s.created_at)
           from public.service_portfolio_items sp
           join public.services s on s.id = sp.service_id
           where sp.portfolio_item_id = x.id and s.status = 'published' and s.deleted_at is null
         ), '[]'::jsonb) else coalesce((
           select jsonb_agg(jsonb_build_object(
                    'name', s.name, 'slug', s.slug, 'starting_price_inr', s.starting_price_inr))
           from public.experiences e
           join public.services s on s.id = e.service_id
           where e.id = x.experience_id and s.status = 'published' and s.deleted_at is null
         ), '[]'::jsonb) end,
         x.experience_id, x.author_name
  from public.explore_images x
  join public.creator_profiles c on c.id = x.creator_id
  left join public.cities ci on ci.id = c.city_id
  left join lateral (
    select cat.slug, cat.name
    from public.creator_categories cc
    join public.categories cat on cat.id = cc.category_id
    where cc.creator_id = c.id and cat.is_active
    order by cat.sort_order, cat.name
    limit 1
  ) cat on true
  where x.id = item_id;
$$;

create or replace function public.explore_related(item_id uuid, max_items integer default 12)
returns table (
  id uuid, kind text, thumb_path text, width integer, height integer, caption text,
  created_at timestamptz, creator_slug text, creator_name text, same_creator boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with source as (
    select x.creator_id from public.explore_images x where x.id = item_id
  ),
  candidates as (
    select x.id, x.kind, x.thumb_path, x.width, x.height, x.caption, x.created_at, x.sort_order,
           c.slug, c.display_name, (x.creator_id = s.creator_id) as same_creator
    from source s
    join public.explore_images x on x.id <> item_id
    join public.creator_profiles c on c.id = x.creator_id
    where x.creator_id = s.creator_id or exists (
      select 1 from public.creator_categories a
      join public.creator_categories b on b.category_id = a.category_id
      where a.creator_id = s.creator_id and b.creator_id = x.creator_id
    )
  )
  select id, kind, thumb_path, width, height, caption, created_at, slug, display_name, same_creator
  from (
    select *, row_number() over (partition by same_creator order by created_at desc, id desc) as n
    from candidates
  ) ranked
  where not same_creator or n <= 6
  order by same_creator desc, case when same_creator and kind = 'portfolio' then sort_order end,
           created_at desc, id desc
  limit least(greatest(coalesce(max_items, 12), 1), 24);
$$;

revoke execute on function public.explore_item(uuid) from public;
grant execute on function public.explore_item(uuid) to anon, authenticated, service_role;
