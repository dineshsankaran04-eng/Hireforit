-- Milestone 7: Studio analytics and the Admin area.
--
-- * analytics_events: profile and portfolio views, one per viewer per day.
-- * creator_stats(): a creator's own numbers (views, contact taps, saves, experiences).
-- * admin_audit_logs: every admin action, insert-only.
-- * admin_* functions: the only way admins change other people's data. Each one
--   checks is_admin(), makes the change and writes the audit log in the same
--   transaction, so an action can never happen without its log entry.
--
-- Grants are explicit: hosted projects have no default grants.

------------------------------------------------------------------------------
-- Analytics
------------------------------------------------------------------------------

create table public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.creator_profiles (id) on delete cascade,
  event text not null check (event in ('profile_view', 'portfolio_view')),
  -- Salted hash of the viewer (computed on the server, never an IP or account id).
  viewer_hash text not null check (char_length(viewer_hash) between 16 and 128),
  day date not null default ((now() at time zone 'Asia/Kolkata')::date),
  created_at timestamptz not null default now()
);
-- One view per viewer per creator per event per day.
create unique index analytics_events_daily_viewer on public.analytics_events (creator_id, event, day, viewer_hash);
create index analytics_events_creator_day_idx on public.analytics_events (creator_id, day);

alter table public.analytics_events enable row level security;
create policy "analytics_events: admin read" on public.analytics_events
  for select to authenticated using (public.is_admin());

revoke all on public.analytics_events from anon, authenticated, service_role;
grant select on public.analytics_events to authenticated;
grant select, insert, delete on public.analytics_events to service_role;

-- Called by the server (service role) after it has hashed the viewer. Views of
-- non-public creators are ignored. Returns true when the view was new today.
create or replace function public.record_creator_view(target uuid, event text, viewer text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  inserted integer;
begin
  if event not in ('profile_view', 'portfolio_view') or not public.creator_is_public(target) then
    return false;
  end if;
  insert into public.analytics_events (creator_id, event, viewer_hash)
  values (target, event, viewer)
  on conflict do nothing;
  get diagnostics inserted = row_count;
  return inserted > 0;
end;
$$;

revoke execute on function public.record_creator_view(uuid, text, text) from public, anon, authenticated;
grant execute on function public.record_creator_view(uuid, text, text) to service_role;

-- The signed-in creator's own numbers for the last `days` days (1–90), plus a
-- daily series of profile views for the chart.
create or replace function public.creator_stats(days integer default 30)
returns table (
  profile_views integer, portfolio_views integer, call_taps integer, whatsapp_taps integer,
  plan_shares integer, saves integer, experiences integer, average_rating numeric, daily jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (
    select c.id from public.creator_profiles c
    where c.owner_id = auth.uid() and c.deleted_at is null
  ),
  period as (
    select least(greatest(coalesce(days, 30), 1), 90) as n,
           ((now() at time zone 'Asia/Kolkata')::date - least(greatest(coalesce(days, 30), 1), 90) + 1) as since
  )
  select
    (select count(*)::integer from public.analytics_events a, period p
      where a.creator_id = me.id and a.event = 'profile_view' and a.day >= p.since),
    (select count(*)::integer from public.analytics_events a, period p
      where a.creator_id = me.id and a.event = 'portfolio_view' and a.day >= p.since),
    (select count(*)::integer from public.contact_events e, period p
      where e.creator_id = me.id and e.channel = 'call'
        and (e.created_at at time zone 'Asia/Kolkata')::date >= p.since),
    (select count(*)::integer from public.contact_events e, period p
      where e.creator_id = me.id and e.channel = 'whatsapp'
        and (e.created_at at time zone 'Asia/Kolkata')::date >= p.since),
    (select count(*)::integer from public.contact_events e, period p
      where e.creator_id = me.id and e.channel = 'plan_share'
        and (e.created_at at time zone 'Asia/Kolkata')::date >= p.since),
    (select count(*)::integer from public.saved_creators s where s.creator_id = me.id),
    (select count(*)::integer from public.experiences x
      where x.creator_id = me.id and x.status = 'published' and x.deleted_at is null),
    (select round(avg(x.rating), 1) from public.experiences x
      where x.creator_id = me.id and x.status = 'published' and x.deleted_at is null),
    (select jsonb_agg(jsonb_build_object('day', d::date, 'views', coalesce(v.n, 0)) order by d)
       from period p
       cross join generate_series(p.since, (now() at time zone 'Asia/Kolkata')::date, interval '1 day') d
       left join (
         select a.day, count(*)::integer as n from public.analytics_events a
         where a.creator_id = me.id and a.event = 'profile_view' group by a.day
       ) v on v.day = d::date)
  from me;
$$;

revoke execute on function public.creator_stats(integer) from public, anon;
grant execute on function public.creator_stats(integer) to authenticated, service_role;

------------------------------------------------------------------------------
-- Audit log
------------------------------------------------------------------------------

create table public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.profiles (id) on delete set null,
  action text not null check (char_length(action) between 3 and 60),
  target_type text not null check (char_length(target_type) between 3 and 40),
  target_id uuid,
  before jsonb,
  after jsonb,
  note text check (note is null or char_length(note) <= 500),
  created_at timestamptz not null default now()
);
create index admin_audit_logs_created_idx on public.admin_audit_logs (created_at desc);
create index admin_audit_logs_target_idx on public.admin_audit_logs (target_type, target_id);

alter table public.admin_audit_logs enable row level security;
create policy "admin_audit_logs: admin read" on public.admin_audit_logs
  for select to authenticated using (public.is_admin());

-- Insert-only: written by the admin functions below; nobody updates or deletes.
revoke all on public.admin_audit_logs from anon, authenticated, service_role;
grant select on public.admin_audit_logs to authenticated;
grant select on public.admin_audit_logs to service_role;

create or replace function public.audit_log_immutable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'The audit log cannot be changed' using errcode = '42501';
end;
$$;
create trigger admin_audit_logs_immutable before update or delete on public.admin_audit_logs
  for each row execute function public.audit_log_immutable();

-- Internal helpers for the admin functions (not callable from the API).
create or replace function public.require_admin()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  return auth.uid();
end;
$$;

create or replace function public.write_audit(
  action text, target_type text, target_id uuid, before jsonb, after jsonb, note text
)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  insert into public.admin_audit_logs (admin_id, action, target_type, target_id, before, after, note)
  values (auth.uid(), action, target_type, target_id, before, after, nullif(left(trim(coalesce(note, '')), 500), ''));
$$;

revoke execute on function public.require_admin(), public.write_audit(text, text, uuid, jsonb, jsonb, text),
  public.audit_log_immutable() from public, anon, authenticated;

------------------------------------------------------------------------------
-- More notification types for moderation outcomes
------------------------------------------------------------------------------

alter table public.notifications drop constraint notifications_type_check;
alter table public.notifications add constraint notifications_type_check check (type in (
  'experience_tagged', 'experience_hidden', 'experience_restored', 'experience_removed',
  'photo_removed', 'profile_suspended', 'profile_restored'
));

------------------------------------------------------------------------------
-- Moderation
------------------------------------------------------------------------------

-- Closes open reports about a target (an experience also covers its photos).
create or replace function public.close_reports(kind text, target uuid, outcome text)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  closed integer;
begin
  update public.reports r
  set status = outcome, resolved_by = auth.uid(), resolved_at = now()
  where r.status = 'open' and (
    (r.target_type = kind and r.target_id = target)
    or (kind = 'experience' and r.target_type = 'experience_photo'
        and r.target_id in (select p.id from public.experience_photos p where p.experience_id = target))
  );
  get diagnostics closed = row_count;
  return closed;
end;
$$;
revoke execute on function public.close_reports(text, uuid, text) from public, anon, authenticated;

-- Publish (restore), hide or remove an experience. Restoring dismisses its open
-- reports and resets the count; hiding or removing marks them actioned.
create or replace function public.admin_set_experience_status(target uuid, new_status text, note text default null)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  e public.experiences;
begin
  perform public.require_admin();
  if new_status not in ('published', 'hidden', 'removed') then
    raise exception 'Unknown status' using errcode = '22023';
  end if;
  select * into e from public.experiences where id = target and deleted_at is null for update;
  if not found then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  if e.status = new_status then
    return;
  end if;

  update public.experiences
  set status = new_status, report_count = case when new_status = 'published' then 0 else report_count end
  where id = target;
  perform public.close_reports('experience', target, case when new_status = 'published' then 'dismissed' else 'actioned' end);
  perform public.write_audit('experience.' || new_status, 'experience', target,
    jsonb_build_object('status', e.status, 'report_count', e.report_count),
    jsonb_build_object('status', new_status), note);

  insert into public.notifications (user_id, type, payload)
  values (e.author_id,
          case new_status when 'published' then 'experience_restored'
                          when 'removed' then 'experience_removed' else 'experience_hidden' end,
          jsonb_build_object('experience_id', e.id, 'title', e.title));
end;
$$;

-- Publish, hide or remove a portfolio image.
create or replace function public.admin_set_portfolio_item_status(target uuid, new_status text, note text default null)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  i public.portfolio_items;
  owner uuid;
begin
  perform public.require_admin();
  if new_status not in ('published', 'hidden', 'removed') then
    raise exception 'Unknown status' using errcode = '22023';
  end if;
  select * into i from public.portfolio_items where id = target and deleted_at is null for update;
  if not found then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  if i.status = new_status then
    return;
  end if;
  update public.portfolio_items set status = new_status where id = target;
  perform public.close_reports('portfolio_item', target, case when new_status = 'published' then 'dismissed' else 'actioned' end);
  perform public.write_audit('portfolio_item.' || new_status, 'portfolio_item', target,
    jsonb_build_object('status', i.status), jsonb_build_object('status', new_status), note);
  if new_status <> 'published' then
    select c.owner_id into owner from public.creator_profiles c where c.id = i.creator_id;
    insert into public.notifications (user_id, type, payload)
    values (owner, 'photo_removed', jsonb_build_object('caption', i.caption));
  end if;
end;
$$;

-- Remove a single photo from an experience (the experience itself stays).
create or replace function public.admin_remove_experience_photo(target uuid, note text default null)
returns table (image_path text, thumb_path text, experience_id uuid)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  p public.experience_photos;
  author uuid;
begin
  perform public.require_admin();
  select * into p from public.experience_photos where id = target;
  if not found then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  delete from public.experience_photos where id = target;
  perform public.close_reports('experience_photo', target, 'actioned');
  perform public.write_audit('experience_photo.removed', 'experience_photo', target,
    jsonb_build_object('experience_id', p.experience_id, 'image_path', p.image_path), null, note);
  select e.author_id into author from public.experiences e where e.id = p.experience_id;
  insert into public.notifications (user_id, type, payload)
  values (author, 'photo_removed', jsonb_build_object('experience_id', p.experience_id));
  return query select p.image_path, p.thumb_path, p.experience_id;
end;
$$;

-- Close a report without changing the content.
create or replace function public.admin_resolve_report(target uuid, outcome text, note text default null)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r public.reports;
begin
  perform public.require_admin();
  if outcome not in ('actioned', 'dismissed') then
    raise exception 'Unknown outcome' using errcode = '22023';
  end if;
  select * into r from public.reports where id = target for update;
  if not found then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  update public.reports set status = outcome, resolved_by = auth.uid(), resolved_at = now() where id = target;
  perform public.write_audit('report.' || outcome, 'report', target,
    jsonb_build_object('status', r.status), jsonb_build_object('status', outcome), note);
end;
$$;

-- Suspend or restore a creator profile. Suspended profiles disappear from the
-- site and their owner can't edit them; restoring puts them back as a draft, so
-- the creator re-publishes once the profile is in order.
create or replace function public.admin_set_creator_status(target uuid, suspend boolean, note text default null)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c public.creator_profiles;
  next_status text;
begin
  perform public.require_admin();
  select * into c from public.creator_profiles where id = target and deleted_at is null for update;
  if not found then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  next_status := case when suspend then 'suspended' else 'draft' end;
  if (suspend and c.status = 'suspended') or (not suspend and c.status <> 'suspended') then
    return;
  end if;
  update public.creator_profiles set status = next_status where id = target;
  if suspend then
    perform public.close_reports('creator', target, 'actioned');
  end if;
  perform public.write_audit(case when suspend then 'creator.suspended' else 'creator.restored' end,
    'creator', target, jsonb_build_object('status', c.status), jsonb_build_object('status', next_status), note);
  insert into public.notifications (user_id, type, payload)
  values (c.owner_id, case when suspend then 'profile_suspended' else 'profile_restored' end,
          jsonb_build_object('creator_slug', c.slug));
end;
$$;

-- Suspend or restore an account. Admins can't suspend themselves or other admins.
-- A suspended account's creator profile is suspended too.
create or replace function public.admin_set_account_status(target uuid, suspend boolean, note text default null)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  p public.profiles;
  next_status text := case when suspend then 'suspended' else 'active' end;
  creator uuid;
begin
  perform public.require_admin();
  select * into p from public.profiles where id = target for update;
  if not found then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  if suspend and (target = auth.uid() or p.is_admin) then
    raise exception 'Admins cannot be suspended here' using errcode = '42501';
  end if;
  if p.status = next_status then
    return;
  end if;
  update public.profiles set status = next_status where id = target;
  perform public.write_audit(case when suspend then 'account.suspended' else 'account.restored' end,
    'account', target, jsonb_build_object('status', p.status), jsonb_build_object('status', next_status), note);
  select c.id into creator from public.creator_profiles c where c.owner_id = target and c.deleted_at is null;
  if creator is not null then
    perform public.admin_set_creator_status(creator, suspend, 'With the account');
  end if;
end;
$$;

-- Categories and cities (D6): add or edit. Deleting is replaced by switching off.
create or replace function public.admin_save_category(
  target uuid, name text, slug text, icon text, sort_order integer, is_active boolean
)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  before_row jsonb;
  saved uuid;
begin
  perform public.require_admin();
  if target is null then
    insert into public.categories (name, slug, icon, sort_order, is_active)
    values (trim(name), slug, nullif(trim(coalesce(icon, '')), ''), coalesce(sort_order, 0), coalesce(is_active, true))
    returning id into saved;
  else
    select to_jsonb(c) into before_row from public.categories c where c.id = target for update;
    if before_row is null then
      raise exception 'Not found' using errcode = 'P0002';
    end if;
    update public.categories c
    set name = trim(admin_save_category.name), slug = admin_save_category.slug,
        icon = nullif(trim(coalesce(admin_save_category.icon, '')), ''),
        sort_order = coalesce(admin_save_category.sort_order, 0),
        is_active = coalesce(admin_save_category.is_active, true)
    where c.id = target
    returning c.id into saved;
  end if;
  perform public.write_audit(case when target is null then 'category.created' else 'category.updated' end,
    'category', saved, before_row, (select to_jsonb(c) from public.categories c where c.id = saved), null);
  return saved;
end;
$$;

create or replace function public.admin_save_city(
  target uuid, name text, state text, slug text, sort_order integer, is_active boolean
)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  before_row jsonb;
  saved uuid;
begin
  perform public.require_admin();
  if target is null then
    insert into public.cities (name, state, slug, sort_order, is_active)
    values (trim(name), trim(state), slug, coalesce(sort_order, 0), coalesce(is_active, true))
    returning id into saved;
  else
    select to_jsonb(c) into before_row from public.cities c where c.id = target for update;
    if before_row is null then
      raise exception 'Not found' using errcode = 'P0002';
    end if;
    update public.cities c
    set name = trim(admin_save_city.name), state = trim(admin_save_city.state), slug = admin_save_city.slug,
        sort_order = coalesce(admin_save_city.sort_order, 0), is_active = coalesce(admin_save_city.is_active, true)
    where c.id = target
    returning c.id into saved;
  end if;
  perform public.write_audit(case when target is null then 'city.created' else 'city.updated' end,
    'city', saved, before_row, (select to_jsonb(c) from public.cities c where c.id = saved), null);
  return saved;
end;
$$;

------------------------------------------------------------------------------
-- Deleting your own creator profile or account
------------------------------------------------------------------------------

-- Image files that go away with the signed-in person's creator profile and, when
-- with_account is true, their account. folder_id is the id in the file's folder
-- (a creator or an experience), which the server checks before deleting a file.
create or replace function public.my_media_files(with_account boolean default false)
returns table (folder_id uuid, path text)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (
    select c.id from public.creator_profiles c where c.owner_id = auth.uid()
  )
  select c.id, c.avatar_path from public.creator_profiles c join me on me.id = c.id where c.avatar_path is not null
  union all
  select i.creator_id, unnest(array[i.image_path, i.thumb_path]) from public.portfolio_items i join me on me.id = i.creator_id
  union all
  select s.creator_id, s.cover_path from public.services s join me on me.id = s.creator_id where s.cover_path is not null
  union all
  -- Experiences about the creator are deleted with the profile, so their photos go too.
  select p.experience_id, unnest(array[p.image_path, p.thumb_path])
  from public.experience_photos p join public.experiences e on e.id = p.experience_id
  where e.creator_id in (select id from me)
     or (with_account and e.author_id = auth.uid());
$$;

-- Deletes the signed-in person's creator profile and everything on it. A
-- suspended profile can't be deleted (that would undo the suspension).
create or replace function public.delete_my_creator_profile()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c public.creator_profiles;
begin
  if not public.is_active_user() then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  select * into c from public.creator_profiles where owner_id = auth.uid() for update;
  if not found then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  if c.status = 'suspended' then
    raise exception 'Suspended profiles cannot be deleted' using errcode = '42501';
  end if;
  delete from public.creator_profiles where id = c.id;
end;
$$;

revoke execute on function public.my_media_files(boolean), public.delete_my_creator_profile() from public, anon;
grant execute on function public.my_media_files(boolean), public.delete_my_creator_profile() to authenticated;

------------------------------------------------------------------------------
-- Admin reads
------------------------------------------------------------------------------

create or replace function public.admin_stats()
returns table (
  accounts integer, new_accounts_7d integer, suspended_accounts integer,
  creators_published integer, creators_draft integer, creators_suspended integer,
  experiences_published integer, experiences_hidden integer, open_reports integer,
  contact_taps_30d integer, profile_views_30d integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  return query select
    (select count(*)::integer from public.profiles),
    (select count(*)::integer from public.profiles where created_at > now() - interval '7 days'),
    (select count(*)::integer from public.profiles where status = 'suspended'),
    (select count(*)::integer from public.creator_profiles where status = 'published' and deleted_at is null),
    (select count(*)::integer from public.creator_profiles where status = 'draft' and deleted_at is null),
    (select count(*)::integer from public.creator_profiles where status = 'suspended' and deleted_at is null),
    (select count(*)::integer from public.experiences where status = 'published' and deleted_at is null),
    (select count(*)::integer from public.experiences where status = 'hidden' and deleted_at is null),
    (select count(*)::integer from public.reports where status = 'open'),
    (select count(*)::integer from public.contact_events where created_at > now() - interval '30 days'),
    (select count(*)::integer from public.analytics_events
      where event = 'profile_view' and created_at > now() - interval '30 days');
end;
$$;

-- Reports grouped by what they are about, with enough to judge them.
create or replace function public.admin_list_reports(only_open boolean default true, max_items integer default 100)
returns table (
  target_type text, target_id uuid, report_count integer, reasons text[], details text[],
  first_reported timestamptz, last_reported timestamptz, status text,
  title text, thumb_path text, creator_slug text, creator_name text, content_status text, link text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  return query
  with grouped as (
    select r.target_type, r.target_id, count(*)::integer as n,
           array_agg(distinct r.reason) as reasons,
           array_remove(array_agg(r.details order by r.created_at desc), null) as details,
           min(r.created_at) as first_at, max(r.created_at) as last_at,
           case when bool_or(r.status = 'open') then 'open' else max(r.status) end as status
    from public.reports r
    where not only_open or r.status = 'open'
    group by r.target_type, r.target_id
  )
  select g.target_type, g.target_id, g.n, g.reasons, g.details[1:5], g.first_at, g.last_at, g.status,
         coalesce(e.title, ee.title, i.caption, c.display_name),
         coalesce(ph.thumb_path, i.thumb_path,
                  (select p2.thumb_path from public.experience_photos p2 where p2.experience_id = e.id
                   order by p2.sort_order limit 1)),
         coalesce(ce.slug, cee.slug, ci.slug, c.slug),
         coalesce(ce.display_name, cee.display_name, ci.display_name, c.display_name),
         coalesce(e.status, ee.status, i.status, c.status),
         case g.target_type
           when 'experience' then '/experiences/' || g.target_id
           when 'experience_photo' then '/experiences/' || ph.experience_id
           when 'portfolio_item' then '/creator/' || ci.slug
           else '/creator/' || c.slug end
  from grouped g
  left join public.experiences e on g.target_type = 'experience' and e.id = g.target_id
  left join public.creator_profiles ce on ce.id = e.creator_id
  left join public.experience_photos ph on g.target_type = 'experience_photo' and ph.id = g.target_id
  left join public.experiences ee on ee.id = ph.experience_id
  left join public.creator_profiles cee on cee.id = ee.creator_id
  left join public.portfolio_items i on g.target_type = 'portfolio_item' and i.id = g.target_id
  left join public.creator_profiles ci on ci.id = i.creator_id
  left join public.creator_profiles c on g.target_type = 'creator' and c.id = g.target_id
  order by (g.status = 'open') desc, g.n desc, g.last_at desc
  limit least(greatest(coalesce(max_items, 100), 1), 500);
end;
$$;

-- People, with their email (from auth) and creator profile, newest first.
create or replace function public.admin_list_users(search text default null, max_items integer default 50, page_offset integer default 0)
returns table (
  id uuid, full_name text, email text, status text, is_admin boolean, created_at timestamptz,
  creator_id uuid, creator_slug text, creator_name text, creator_status text, total_count integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  q text := nullif(trim(coalesce(search, '')), '');
begin
  perform public.require_admin();
  return query
  select p.id, p.full_name, u.email::text, p.status, p.is_admin, p.created_at,
         c.id, c.slug, c.display_name, c.status,
         (count(*) over ())::integer
  from public.profiles p
  join auth.users u on u.id = p.id
  left join public.creator_profiles c on c.owner_id = p.id and c.deleted_at is null
  where q is null
     or p.full_name ilike '%' || replace(replace(q, '%', '\%'), '_', '\_') || '%'
     or u.email ilike '%' || replace(replace(q, '%', '\%'), '_', '\_') || '%'
     or c.display_name ilike '%' || replace(replace(q, '%', '\%'), '_', '\_') || '%'
  order by p.created_at desc
  limit least(greatest(coalesce(max_items, 50), 1), 200)
  offset greatest(coalesce(page_offset, 0), 0);
end;
$$;

-- Recent and hidden experiences for the content page.
create or replace function public.admin_list_experiences(status_filter text default null, max_items integer default 50)
returns table (
  id uuid, title text, status text, report_count integer, created_at timestamptz,
  author_name text, creator_slug text, creator_name text, photo_count integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  return query
  select e.id, e.title, e.status, e.report_count, e.created_at, p.full_name, c.slug, c.display_name,
         (select count(*)::integer from public.experience_photos ph where ph.experience_id = e.id)
  from public.experiences e
  join public.profiles p on p.id = e.author_id
  join public.creator_profiles c on c.id = e.creator_id
  where e.deleted_at is null and (status_filter is null or e.status = status_filter)
  order by (e.status = 'hidden') desc, e.created_at desc
  limit least(greatest(coalesce(max_items, 50), 1), 200);
end;
$$;

revoke execute on function
  public.admin_set_experience_status(uuid, text, text),
  public.admin_set_portfolio_item_status(uuid, text, text),
  public.admin_remove_experience_photo(uuid, text),
  public.admin_resolve_report(uuid, text, text),
  public.admin_set_creator_status(uuid, boolean, text),
  public.admin_set_account_status(uuid, boolean, text),
  public.admin_save_category(uuid, text, text, text, integer, boolean),
  public.admin_save_city(uuid, text, text, text, integer, boolean),
  public.admin_stats(),
  public.admin_list_reports(boolean, integer),
  public.admin_list_users(text, integer, integer),
  public.admin_list_experiences(text, integer)
from public, anon;
grant execute on function
  public.admin_set_experience_status(uuid, text, text),
  public.admin_set_portfolio_item_status(uuid, text, text),
  public.admin_remove_experience_photo(uuid, text),
  public.admin_resolve_report(uuid, text, text),
  public.admin_set_creator_status(uuid, boolean, text),
  public.admin_set_account_status(uuid, boolean, text),
  public.admin_save_category(uuid, text, text, text, integer, boolean),
  public.admin_save_city(uuid, text, text, text, integer, boolean),
  public.admin_stats(),
  public.admin_list_reports(boolean, integer),
  public.admin_list_users(text, integer, integer),
  public.admin_list_experiences(text, integer)
to authenticated;
