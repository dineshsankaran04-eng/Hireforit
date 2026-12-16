-- RLS and rule tests for Milestone 3 (creator ecosystem). Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(35);

-- Start from an empty app (local demo data is removed inside this rolled-back transaction).
delete from auth.users where email like '%@demo.test';

-- Identities: customer A, creator B (Ravi), creator C (Meena), admin, suspended creator S.
insert into auth.users (id, email, raw_user_meta_data) values
  ('a1111111-1111-1111-1111-111111111111', 'a@test.local', '{"full_name":"Asha"}'),
  ('b2222222-2222-2222-2222-222222222222', 'b@test.local', '{"full_name":"Ravi"}'),
  ('c3333333-3333-3333-3333-333333333333', 'c@test.local', '{"full_name":"Meena"}'),
  ('d4444444-4444-4444-4444-444444444444', 'admin@test.local', '{}'),
  ('e5555555-5555-5555-5555-555555555555', 's@test.local', '{}');
update public.profiles set is_admin = true where id = 'd4444444-4444-4444-4444-444444444444';

insert into public.creator_profiles (id, owner_id, display_name, slug) values
  ('bbbbbbbb-0000-0000-0000-000000000001', 'b2222222-2222-2222-2222-222222222222', 'Ravi Studio', 'ravi-studio'),
  ('cccccccc-0000-0000-0000-000000000001', 'c3333333-3333-3333-3333-333333333333', 'Meena Mehndi', 'meena-mehndi'),
  ('eeeeeeee-0000-0000-0000-000000000001', 'e5555555-5555-5555-5555-555555555555', 'Suspended Sam', 'suspended-sam');
update public.profiles set status = 'suspended' where id = 'e5555555-5555-5555-5555-555555555555';

create or replace function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- Creator B builds a profile ------------------------------------------------------
select pg_temp.act_as('b2222222-2222-2222-2222-222222222222');
select lives_ok($$ update public.creator_profiles set bio = 'Wedding and portrait photographer in Chennai.',
    city_id = (select id from public.cities where slug = 'chennai'), contact_phone = '+919876543210',
    starting_price_inr = 15000, avatar_path = 'avatars/bbbbbbbb-0000-0000-0000-000000000001/00000000-0000-0000-0000-00000000000a-d.webp', specialties = '{weddings,candid}'
  where id = 'bbbbbbbb-0000-0000-0000-000000000001' $$, 'creator can fill in their details');
select throws_ok($$ update public.creator_profiles set contact_phone = '12345' where owner_id = auth.uid() $$,
  '23514', null, 'phone numbers must be in +91… format');
select throws_ok($$ update public.creator_profiles set published_at = now() where owner_id = auth.uid() $$,
  '42501', null, 'published_at is set by the database, not the creator');
select throws_ok($$ update public.creator_profiles set status = 'published' where owner_id = auth.uid() $$,
  '23514', 'Profile is not ready to publish: category, portfolio, service',
  'publishing is refused while parts are missing');
select is(public.creator_publish_gaps('bbbbbbbb-0000-0000-0000-000000000001'),
  array['category', 'portfolio', 'service'], 'the checklist lists what is missing');
select lives_ok($$ insert into public.creator_categories (creator_id, category_id)
  select 'bbbbbbbb-0000-0000-0000-000000000001', id from public.categories where slug = 'photographers' $$,
  'creator can pick a category');
select lives_ok($$ insert into public.portfolio_items (id, creator_id, image_path, thumb_path, width, height)
  values ('bbbbbbbb-1111-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', 'portfolio/bbbbbbbb-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000001-d.webp', 'portfolio/bbbbbbbb-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000001-t.webp', 1600, 1067),
         ('bbbbbbbb-1111-0000-0000-000000000002', 'bbbbbbbb-0000-0000-0000-000000000001', 'portfolio/bbbbbbbb-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000002-d.webp', 'portfolio/bbbbbbbb-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000002-t.webp', 1200, 1600),
         ('bbbbbbbb-1111-0000-0000-000000000003', 'bbbbbbbb-0000-0000-0000-000000000001', 'portfolio/bbbbbbbb-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000003-d.webp', 'portfolio/bbbbbbbb-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000003-t.webp', 1600, 1600) $$,
  'creator can add portfolio images');
select throws_ok($$ insert into public.portfolio_items (creator_id, image_path, thumb_path, width, height, status)
  values ('bbbbbbbb-0000-0000-0000-000000000001', 'portfolio/bbbbbbbb-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000004-d.webp', 'portfolio/bbbbbbbb-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000004-t.webp', 10, 10, 'hidden') $$,
  '42501', null, 'creator cannot add hidden items (moderation is admin-only)');
select lives_ok($$ insert into public.services (id, creator_id, name, slug, starting_price_inr, status)
  values ('bbbbbbbb-2222-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001',
          'Wedding photography', 'wedding-photography', 25000, 'published') $$, 'creator can add a service');
select lives_ok($$ insert into public.packages (id, service_id, name, price_inr, inclusions)
  values ('bbbbbbbb-3333-0000-0000-000000000001', 'bbbbbbbb-2222-0000-0000-000000000001', 'Classic', 25000,
          '{"300 edited photos","Online gallery"}') $$, 'creator can add a package');
select lives_ok($$ insert into public.package_options (package_id, kind, label, price_delta_inr, is_default)
  values ('bbbbbbbb-3333-0000-0000-000000000001', 'duration', 'Half day', 0, true),
         ('bbbbbbbb-3333-0000-0000-000000000001', 'duration', 'Full day', 10000, false),
         ('bbbbbbbb-3333-0000-0000-000000000001', 'addon', 'Highlight reel', 1500, false) $$,
  'creator can add planner options');
select lives_ok($$ insert into public.service_portfolio_items (service_id, portfolio_item_id)
  values ('bbbbbbbb-2222-0000-0000-000000000001', 'bbbbbbbb-1111-0000-0000-000000000001') $$,
  'creator can link their own image to their service');
select lives_ok($$ update public.creator_profiles set status = 'published' where owner_id = auth.uid() $$,
  'creator can publish once everything is in place');
select isnt((select published_at from public.creator_profiles where owner_id = auth.uid()), null,
  'publishing stamps published_at');
select ok(exists(select 1 from public.search_creators('photographers chennai') where slug = 'ravi-studio'),
  'search finds the creator by category and city');
reset role;

-- Creator C cannot touch B's work ------------------------------------------------------
select pg_temp.act_as('c3333333-3333-3333-3333-333333333333');
update public.portfolio_items set caption = 'mine now' where id = 'bbbbbbbb-1111-0000-0000-000000000001';
select is((select count(*) from public.portfolio_items where caption = 'mine now')::int, 0,
  'another creator cannot edit B''s portfolio');
select throws_ok($$ insert into public.services (creator_id, name, slug, starting_price_inr)
  values ('bbbbbbbb-0000-0000-0000-000000000001', 'Fake', 'fake', 1) $$, '42501', null,
  'another creator cannot add a service to B''s profile');
select throws_ok($$ insert into public.package_options (package_id, kind, label)
  values ('bbbbbbbb-3333-0000-0000-000000000001', 'addon', 'Free stuff') $$, '42501', null,
  'another creator cannot add options to B''s package');
delete from public.packages where id = 'bbbbbbbb-3333-0000-0000-000000000001';
select is((select count(*) from public.packages)::int, 1, 'another creator cannot delete B''s package');
insert into public.services (id, creator_id, name, slug, starting_price_inr)
  values ('cccccccc-2222-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000001', 'Bridal mehndi', 'bridal-mehndi', 5000);
select throws_ok($$ insert into public.service_portfolio_items (service_id, portfolio_item_id)
  values ('cccccccc-2222-0000-0000-000000000001', 'bbbbbbbb-1111-0000-0000-000000000001') $$, '42501', null,
  'a creator cannot attach someone else''s image to their service');
reset role;

-- Visitors ------------------------------------------------------------------------------
set local role anon;
select is((select count(*) from public.creator_profiles)::int, 1, 'visitors see only published creators');
select is((select count(*) from public.portfolio_items)::int, 3, 'visitors see a published creator''s portfolio');
select is((select count(*) from public.services)::int, 1, 'visitors see published services only');
select is((select count(*) from public.package_options)::int, 3, 'visitors see planner options of public services');
select throws_ok($$ select public.creator_publish_gaps('bbbbbbbb-0000-0000-0000-000000000001') $$, '42501', null,
  'visitors cannot call the publish checklist');
reset role;

-- Customer A ------------------------------------------------------------------------------
select pg_temp.act_as('a1111111-1111-1111-1111-111111111111');
select is((select count(*) from public.services where creator_id = 'cccccccc-0000-0000-0000-000000000001')::int, 0,
  'customers cannot see a draft creator''s services');
reset role;

-- Admin moderation ---------------------------------------------------------------------------
select pg_temp.act_as('d4444444-4444-4444-4444-444444444444');
update public.portfolio_items set status = 'hidden' where id = 'bbbbbbbb-1111-0000-0000-000000000003';
select is((select status from public.portfolio_items where id = 'bbbbbbbb-1111-0000-0000-000000000003'), 'published',
  'admins cannot change images directly (only through the audited function)');
select lives_ok($$ select public.admin_set_portfolio_item_status('bbbbbbbb-1111-0000-0000-000000000003', 'hidden') $$,
  'admin can hide a portfolio image');
reset role;
select pg_temp.act_as('b2222222-2222-2222-2222-222222222222');
update public.portfolio_items set status = 'published' where id = 'bbbbbbbb-1111-0000-0000-000000000003';
select is((select status from public.portfolio_items where id = 'bbbbbbbb-1111-0000-0000-000000000003'), 'hidden',
  'creator cannot un-hide an image an admin hid');
reset role;

-- Image paths must stay in the creator's own folder (audit H1) ---------------------
select pg_temp.act_as('c3333333-3333-3333-3333-333333333333');
select throws_ok($$ update public.creator_profiles
  set avatar_path = 'avatars/bbbbbbbb-0000-0000-0000-000000000001/00000000-0000-0000-0000-00000000000a-d.webp' where owner_id = auth.uid() $$,
  '23514', null, 'a creator cannot point their photo at another creator''s file');
select throws_ok($$ insert into public.portfolio_items (creator_id, image_path, thumb_path, width, height)
  values ('cccccccc-0000-0000-0000-000000000001', 'portfolio/bbbbbbbb-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000001-d.webp',
          'portfolio/bbbbbbbb-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000001-t.webp', 10, 10) $$,
  '23514', null, 'a creator cannot add another creator''s file to their portfolio');
select throws_ok($$ update public.services set cover_path = '../../etc/passwd'
  where id = 'cccccccc-2222-0000-0000-000000000001' $$, '23514', null, 'cover paths must be media keys');
select lives_ok($$ update public.creator_profiles
  set avatar_path = 'avatars/cccccccc-0000-0000-0000-000000000001/00000000-0000-0000-0000-00000000000c-d.webp'
  where owner_id = auth.uid() $$, 'a creator can use a file in their own folder');
reset role;

-- Suspended creator -------------------------------------------------------------------------
select pg_temp.act_as('e5555555-5555-5555-5555-555555555555');
select throws_ok($$ insert into public.portfolio_items (creator_id, image_path, thumb_path, width, height)
  values ('eeeeeeee-0000-0000-0000-000000000001', 'portfolio/eeeeeeee-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000001-d.webp',
          'portfolio/eeeeeeee-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000001-t.webp', 1, 1) $$, '42501', null,
  'suspended creators cannot upload');
reset role;

-- Limits ---------------------------------------------------------------------------------------
select pg_temp.act_as('b2222222-2222-2222-2222-222222222222');
select throws_ok($$ insert into public.creator_categories (creator_id, category_id)
  select 'bbbbbbbb-0000-0000-0000-000000000001', id from public.categories where slug <> 'photographers' $$,
  '23514', null, 'a creator can pick at most 5 categories');
reset role;

select * from finish();
rollback;
