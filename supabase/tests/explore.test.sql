-- Tests for Milestone 5 (Explore). Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

delete from auth.users where email like '%@demo.test';

-- Creator R (published, photographers) with 3 published images and 1 hidden one;
-- creator D (draft) with 1 image.
insert into auth.users (id, email, raw_user_meta_data) values
  ('c3333333-3333-3333-3333-333333333333', 'r@test.local', '{"full_name":"Ravi"}'),
  ('d4444444-4444-4444-4444-444444444444', 'd@test.local', '{"full_name":"Divya"}');
insert into public.creator_profiles (id, owner_id, display_name, slug, bio, city_id, contact_phone,
    starting_price_inr, specialties, avatar_path) values
  ('cccccccc-0000-0000-0000-000000000001', 'c3333333-3333-3333-3333-333333333333', 'Ravi Lens', 'ravi-lens',
   'Candid wedding photographer based in Chennai.', (select id from public.cities where slug = 'chennai'),
   '+919800000001', 20000, '{Candid}',
   'avatars/cccccccc-0000-0000-0000-000000000001/00000000-0000-0000-0000-00000000000c-d.webp'),
  ('dddddddd-0000-0000-0000-000000000001', 'd4444444-4444-4444-4444-444444444444', 'Divya Draft', 'divya-draft',
   null, null, null, null, '{}', null);
insert into public.creator_categories (creator_id, category_id)
  select 'cccccccc-0000-0000-0000-000000000001', id from public.categories where slug = 'photographers';
insert into public.portfolio_items (id, creator_id, image_path, thumb_path, width, height, sort_order, created_at)
  select ('eeeeeeee-0000-0000-0000-00000000000' || n)::uuid, 'cccccccc-0000-0000-0000-000000000001',
         'portfolio/cccccccc-0000-0000-0000-000000000001/00000000-0000-0000-0000-00000000000' || n || '-d.webp',
         'portfolio/cccccccc-0000-0000-0000-000000000001/00000000-0000-0000-0000-00000000000' || n || '-t.webp',
         1600, 1200, n, now() - n * interval '1 hour'
  from generate_series(1, 4) n;
insert into public.portfolio_items (id, creator_id, image_path, thumb_path, width, height)
  values ('eeeeeeee-0000-0000-0000-00000000000d', 'dddddddd-0000-0000-0000-000000000001',
    'portfolio/dddddddd-0000-0000-0000-000000000001/00000000-0000-0000-0000-00000000000d-d.webp',
    'portfolio/dddddddd-0000-0000-0000-000000000001/00000000-0000-0000-0000-00000000000d-t.webp', 800, 800);
insert into public.services (id, creator_id, name, slug, starting_price_inr, status) values
  ('cccccccc-2222-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000001', 'Pre-wedding shoot',
   'pre-wedding-shoot', 20000, 'published'),
  ('cccccccc-2222-0000-0000-000000000002', 'cccccccc-0000-0000-0000-000000000001', 'Secret draft',
   'secret-draft', 1000, 'draft');
insert into public.packages (service_id, name, price_inr) values
  ('cccccccc-2222-0000-0000-000000000001', 'Classic', 20000);
insert into public.service_portfolio_items (service_id, portfolio_item_id) values
  ('cccccccc-2222-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-000000000001'),
  ('cccccccc-2222-0000-0000-000000000002', 'eeeeeeee-0000-0000-0000-000000000001');
update public.creator_profiles set status = 'published' where id = 'cccccccc-0000-0000-0000-000000000001';
-- Moderation hides image 4 (as an admin would).
update public.portfolio_items set status = 'hidden' where id = 'eeeeeeee-0000-0000-0000-000000000004';

set local role anon;

select is((select array_agg(id order by created_at desc) from public.explore_feed()),
  array['eeeeeeee-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-000000000002',
        'eeeeeeee-0000-0000-0000-000000000003']::uuid[],
  'visitors see published images of published creators, newest first');
select is((select count(*) from public.explore_feed() where creator_slug = 'divya-draft')::int, 0,
  'draft creators stay out of the feed');
select is((select count(*) from public.explore_feed('photographers'))::int, 3, 'category filter matches');
select is((select count(*) from public.explore_feed('makeup-artists'))::int, 0, 'category filter excludes');

-- Cursor pagination: page 2 starts after page 1's last item, with no repeats.
select is((select array_agg(id order by created_at desc) from public.explore_feed(
    before_created => (select created_at from public.explore_feed(page_size => 2) order by created_at limit 1),
    before_id => 'eeeeeeee-0000-0000-0000-000000000002', page_size => 2)),
  array['eeeeeeee-0000-0000-0000-000000000003']::uuid[], 'the next page continues without repeats');
select is((select count(*) from public.explore_feed(page_size => 1000))::int, 3, 'page size is capped safely');

select is((select creator_slug from public.explore_item('eeeeeeee-0000-0000-0000-000000000001')), 'ravi-lens',
  'image detail names the creator');
select is((select category_slug from public.explore_item('eeeeeeee-0000-0000-0000-000000000001')), 'photographers',
  'image detail includes the category');
select is((select services from public.explore_item('eeeeeeee-0000-0000-0000-000000000001')),
  '[{"name": "Pre-wedding shoot", "slug": "pre-wedding-shoot", "starting_price_inr": 20000}]'::jsonb,
  'image detail lists only published services');
select is((select count(*) from public.explore_item('eeeeeeee-0000-0000-0000-000000000004'))::int, 0,
  'hidden images have no detail');
select is((select count(*) from public.explore_item('eeeeeeee-0000-0000-0000-00000000000d'))::int, 0,
  'images of draft creators have no detail');

select is((select array_agg(id order by id) from public.explore_related('eeeeeeee-0000-0000-0000-000000000001')),
  array['eeeeeeee-0000-0000-0000-000000000002', 'eeeeeeee-0000-0000-0000-000000000003']::uuid[],
  'related images exclude the image itself and hidden images');
select is((select count(*) from public.explore_related('eeeeeeee-0000-0000-0000-00000000000d'))::int, 0,
  'no related images for a non-public image');
reset role;

select ok(not exists (
    select 1 from information_schema.routines r
    join information_schema.parameters p on p.specific_name = r.specific_name
    where r.routine_schema = 'public' and r.routine_name like 'explore_%'
      and p.parameter_name in ('contact_phone', 'whatsapp_phone')),
  'explore functions never return phone numbers');

select * from finish();
rollback;
