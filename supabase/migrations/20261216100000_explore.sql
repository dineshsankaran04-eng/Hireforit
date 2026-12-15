-- Milestone 5: Explore. A masonry feed of published portfolio images, an image
-- detail with attribution, and related images. Customer experience images join
-- the feed in Milestone 6 (the `kind` column is already part of the results).
--
-- All functions are security definer with a fixed search_path and only ever
-- return published images of published, non-deleted creators. They read no
-- phone numbers. Callers: anon, authenticated and service_role.

-- Feed: newest first, keyset pagination on (created_at, id) so pages never repeat.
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
  select i.id, 'portfolio'::text, i.thumb_path, i.width, i.height, i.caption, i.created_at,
         c.slug, c.display_name
  from public.portfolio_items i
  join public.creator_profiles c on c.id = i.creator_id
  where i.status = 'published' and i.deleted_at is null
    and c.status = 'published' and c.deleted_at is null
    and (
      category_slug is null or exists (
        select 1 from public.creator_categories cc
        join public.categories cat on cat.id = cc.category_id
        where cc.creator_id = c.id and cat.slug = category_slug and cat.is_active
      )
    )
    and (
      before_created is null or before_id is null
      or (i.created_at, i.id) < (before_created, before_id)
    )
  order by i.created_at desc, i.id desc
  limit least(greatest(coalesce(page_size, 24), 1), 48);
$$;

-- One image with its creator, the creator's main category and the published
-- services it illustrates. No rows when the image or its creator isn't public.
create or replace function public.explore_item(item_id uuid)
returns table (
  id uuid, kind text, image_path text, thumb_path text, width integer, height integer,
  caption text, created_at timestamptz,
  creator_slug text, creator_name text, creator_avatar_path text, city_name text,
  category_slug text, category_name text, services jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  select i.id, 'portfolio'::text, i.image_path, i.thumb_path, i.width, i.height,
         i.caption, i.created_at,
         c.slug, c.display_name, c.avatar_path, ci.name,
         cat.slug, cat.name,
         coalesce((
           select jsonb_agg(jsonb_build_object(
                    'name', s.name, 'slug', s.slug, 'starting_price_inr', s.starting_price_inr)
                  order by s.sort_order, s.created_at)
           from public.service_portfolio_items sp
           join public.services s on s.id = sp.service_id
           where sp.portfolio_item_id = i.id and s.status = 'published' and s.deleted_at is null
         ), '[]'::jsonb)
  from public.portfolio_items i
  join public.creator_profiles c on c.id = i.creator_id
  left join public.cities ci on ci.id = c.city_id
  left join lateral (
    select cat.slug, cat.name
    from public.creator_categories cc
    join public.categories cat on cat.id = cc.category_id
    where cc.creator_id = c.id and cat.is_active
    order by cat.sort_order, cat.name
    limit 1
  ) cat on true
  where i.id = item_id
    and i.status = 'published' and i.deleted_at is null
    and c.status = 'published' and c.deleted_at is null;
$$;

-- Related images: more from the same creator first, then the newest images from
-- other creators in the same categories.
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
    select i.creator_id
    from public.portfolio_items i
    join public.creator_profiles c on c.id = i.creator_id
    where i.id = item_id and i.status = 'published' and i.deleted_at is null
      and c.status = 'published' and c.deleted_at is null
  ),
  candidates as (
    select i.id, i.thumb_path, i.width, i.height, i.caption, i.created_at, i.sort_order,
           c.slug, c.display_name, (i.creator_id = s.creator_id) as same_creator
    from source s
    join public.portfolio_items i on i.id <> item_id
    join public.creator_profiles c on c.id = i.creator_id
    where i.status = 'published' and i.deleted_at is null
      and c.status = 'published' and c.deleted_at is null
      and (
        i.creator_id = s.creator_id or exists (
          select 1 from public.creator_categories a
          join public.creator_categories b on b.category_id = a.category_id
          where a.creator_id = s.creator_id and b.creator_id = i.creator_id
        )
      )
  )
  select id, 'portfolio'::text, thumb_path, width, height, caption, created_at, slug, display_name,
         same_creator
  from (
    select *, row_number() over (partition by same_creator order by created_at desc, id desc) as n
    from candidates
  ) ranked
  where not same_creator or n <= 6
  order by same_creator desc, case when same_creator then sort_order end, created_at desc, id desc
  limit least(greatest(coalesce(max_items, 12), 1), 24);
$$;

revoke execute on function
  public.explore_feed(text, timestamptz, uuid, integer),
  public.explore_item(uuid),
  public.explore_related(uuid, integer)
from public;
grant execute on function
  public.explore_feed(text, timestamptz, uuid, integer),
  public.explore_item(uuid),
  public.explore_related(uuid, integer)
to anon, authenticated, service_role;
