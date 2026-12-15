-- RLS and rule tests for Milestone 4 (customer discovery). Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(41);

delete from auth.users where email like '%@demo.test';

-- Customer A, customer B, creator R (published), creator D (draft), suspended customer S.
insert into auth.users (id, email, raw_user_meta_data) values
  ('a1111111-1111-1111-1111-111111111111', 'a@test.local', '{"full_name":"Asha"}'),
  ('b2222222-2222-2222-2222-222222222222', 'b@test.local', '{"full_name":"Bala"}'),
  ('c3333333-3333-3333-3333-333333333333', 'r@test.local', '{"full_name":"Ravi"}'),
  ('d4444444-4444-4444-4444-444444444444', 'd@test.local', '{"full_name":"Divya"}'),
  ('e5555555-5555-5555-5555-555555555555', 's@test.local', '{"full_name":"Sam"}');
update public.profiles set status = 'suspended' where id = 'e5555555-5555-5555-5555-555555555555';

insert into public.creator_profiles (id, owner_id, display_name, slug, bio, city_id, contact_phone,
    whatsapp_phone, starting_price_inr, specialties, avatar_path) values
  ('cccccccc-0000-0000-0000-000000000001', 'c3333333-3333-3333-3333-333333333333', 'Ravi Lens', 'ravi-lens',
   'Candid wedding photographer based in Chennai.', (select id from public.cities where slug = 'chennai'),
   '+919800000001', '+919800000002', 20000, '{Candid,Weddings}', 'avatars/cccccccc-0000-0000-0000-000000000001/00000000-0000-0000-0000-00000000000c-d.webp'),
  ('dddddddd-0000-0000-0000-000000000001', 'd4444444-4444-4444-4444-444444444444', 'Divya Draft', 'divya-draft',
   null, null, '+919800000003', null, null, '{}', null);
insert into public.creator_categories (creator_id, category_id)
  select 'cccccccc-0000-0000-0000-000000000001', id from public.categories where slug = 'photographers';
insert into public.portfolio_items (creator_id, image_path, thumb_path, width, height, sort_order)
  select 'cccccccc-0000-0000-0000-000000000001', 'portfolio/cccccccc-0000-0000-0000-000000000001/00000000-0000-0000-0000-00000000000' || n || '-d.webp',
         'portfolio/cccccccc-0000-0000-0000-000000000001/00000000-0000-0000-0000-00000000000' || n || '-t.webp',
         1600, 1200, n from generate_series(1, 3) n;
insert into public.services (id, creator_id, name, slug, starting_price_inr, status) values
  ('cccccccc-2222-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000001', 'Pre-wedding shoot',
   'pre-wedding-shoot', 20000, 'published'),
  ('cccccccc-2222-0000-0000-000000000002', 'cccccccc-0000-0000-0000-000000000001', 'Secret draft',
   'secret-draft', 1000, 'draft');
insert into public.packages (id, service_id, name, price_inr) values
  ('cccccccc-3333-0000-0000-000000000001', 'cccccccc-2222-0000-0000-000000000001', 'Classic', 20000),
  ('cccccccc-3333-0000-0000-000000000002', 'cccccccc-2222-0000-0000-000000000002', 'Hidden', 1000);
insert into public.package_options (id, package_id, kind, label, price_delta_inr, is_default) values
  ('cccccccc-4444-0000-0000-000000000001', 'cccccccc-3333-0000-0000-000000000001', 'duration', 'Half day', 0, true),
  ('cccccccc-4444-0000-0000-000000000002', 'cccccccc-3333-0000-0000-000000000001', 'duration', 'Full day', 8000, false),
  ('cccccccc-4444-0000-0000-000000000003', 'cccccccc-3333-0000-0000-000000000001', 'addon', 'Highlight reel', 1500, false),
  ('cccccccc-4444-0000-0000-000000000004', 'cccccccc-3333-0000-0000-000000000002', 'addon', 'Other package', 500, false);
update public.creator_profiles set status = 'published' where id = 'cccccccc-0000-0000-0000-000000000001';

create or replace function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- Visitors: search and phone privacy ---------------------------------------------------------
set local role anon;
select throws_ok($$ select contact_phone from public.creator_profiles $$, '42501', null,
  'visitors cannot read phone numbers through the API');
select throws_ok($$ select whatsapp_phone from public.creator_profiles $$, '42501', null,
  'visitors cannot read WhatsApp numbers through the API');
select is((select has_contact_phone from public.creator_profiles where slug = 'ravi-lens'), true,
  'visitors can see that a creator has a phone number');
select is((select array_agg(slug) from public.search_creators('wedding photographer chennai')), array['ravi-lens'],
  'search matches name, category, specialty and city with prefixes');
select is((select count(*) from public.search_creators('pre-wedding'))::int, 1,
  'search matches published service names');
select is((select count(*) from public.search_creators('secret'))::int, 0,
  'search ignores draft service names');
select is((select count(*) from public.search_creators('divya'))::int, 0, 'search never returns draft creators');
select is((select count(*) from public.search_creators(category_slugs => array['photographers'],
  city_slug => 'chennai', max_price => 25000, specialty => 'candid'))::int, 1, 'filters combine');
select is((select count(*) from public.search_creators(max_price => 10000))::int, 0, 'price filter excludes');
select is((select count(*) from public.search_creators('chennai makeup', match_all => false))::int, 1,
  'any-word search is available as a fallback');
select is((select count(*) from public.popular_work())::int, 2, 'popular work shows up to two images per creator');
select is((select count(*) from public.featured_services())::int, 0, 'featured services need a cover image');
select throws_ok($$ select public.reveal_creator_contact('cccccccc-0000-0000-0000-000000000001', 'call') $$,
  '42501', null, 'visitors cannot reveal numbers');
select throws_ok($$ select count(*) from public.saved_creators $$, '42501', null, 'visitors cannot read saves');
select throws_ok($$ select count(*) from public.saved_plans $$, '42501', null, 'visitors cannot read plans');
reset role;

-- Customer A ----------------------------------------------------------------------------------
select pg_temp.act_as('a1111111-1111-1111-1111-111111111111');
select is(public.reveal_creator_contact('cccccccc-0000-0000-0000-000000000001', 'whatsapp'), '+919800000002',
  'a signed-in customer gets the WhatsApp number');
select is(public.reveal_creator_contact('cccccccc-0000-0000-0000-000000000001', 'call'), '+919800000001',
  'a signed-in customer gets the phone number');
select throws_ok($$ select public.reveal_creator_contact('dddddddd-0000-0000-0000-000000000001', 'call') $$,
  'P0002', null, 'numbers of draft creators are not revealed');
select throws_ok($$ insert into public.contact_events (creator_id, channel)
  values ('cccccccc-0000-0000-0000-000000000001', 'call') $$, '42501', null, 'contact events cannot be forged');

select lives_ok($$ insert into public.saved_creators (user_id, creator_id)
  values (auth.uid(), 'cccccccc-0000-0000-0000-000000000001') $$, 'a customer can save a published creator');
select throws_ok($$ insert into public.saved_creators (user_id, creator_id)
  values (auth.uid(), 'dddddddd-0000-0000-0000-000000000001') $$, '42501', null, 'draft creators cannot be saved');
select throws_ok($$ insert into public.saved_creators (user_id, creator_id)
  values ('b2222222-2222-2222-2222-222222222222', 'cccccccc-0000-0000-0000-000000000001') $$, '42501', null,
  'nobody can save on someone else''s behalf');

-- Plan: Full day + Highlight reel = 20000 + 8000 + 1500.
select lives_ok($$ insert into public.saved_plans (id, user_id, package_id, option_ids, notes)
  values ('aaaaaaaa-5555-0000-0000-000000000001', auth.uid(), 'cccccccc-3333-0000-0000-000000000001',
          array['cccccccc-4444-0000-0000-000000000002', 'cccccccc-4444-0000-0000-000000000003']::uuid[],
          'Beach at sunrise') $$, 'a customer can save a plan');
select is((select estimated_total_inr from public.saved_plans where id = 'aaaaaaaa-5555-0000-0000-000000000001'),
  29500, 'the estimate is computed in the database');
select is((select snapshot->'package'->>'name' from public.saved_plans
  where id = 'aaaaaaaa-5555-0000-0000-000000000001'), 'Classic', 'the plan keeps a readable snapshot');
select throws_ok($$ insert into public.saved_plans (user_id, package_id, estimated_total_inr)
  values (auth.uid(), 'cccccccc-3333-0000-0000-000000000001', 1) $$, '42501', null,
  'the browser cannot set the estimate');
select lives_ok($$ insert into public.saved_plans (id, user_id, package_id)
  values ('aaaaaaaa-5555-0000-0000-000000000002', auth.uid(), 'cccccccc-3333-0000-0000-000000000001') $$,
  'a plan without choices is allowed');
select is((select estimated_total_inr from public.saved_plans where id = 'aaaaaaaa-5555-0000-0000-000000000002'),
  20000, 'the default duration is picked when none is chosen');
select throws_ok($$ insert into public.saved_plans (user_id, package_id, option_ids)
  values (auth.uid(), 'cccccccc-3333-0000-0000-000000000001',
          array['cccccccc-4444-0000-0000-000000000001', 'cccccccc-4444-0000-0000-000000000002']::uuid[]) $$,
  '22023', null, 'only one duration can be picked');
select throws_ok($$ insert into public.saved_plans (user_id, package_id, option_ids)
  values (auth.uid(), 'cccccccc-3333-0000-0000-000000000001',
          array['cccccccc-4444-0000-0000-000000000004']::uuid[]) $$,
  '22023', null, 'options from another package are refused');
select throws_ok($$ insert into public.saved_plans (user_id, package_id)
  values (auth.uid(), 'cccccccc-3333-0000-0000-000000000002') $$, 'P0002', null,
  'plans cannot use a draft service''s package');
select throws_ok($$ insert into public.saved_plans (user_id, package_id, event_date)
  values (auth.uid(), 'cccccccc-3333-0000-0000-000000000001', current_date - 3) $$, '22023', null,
  'event dates in the past are refused');
select is(public.share_plan('aaaaaaaa-5555-0000-0000-000000000001'), '+919800000002',
  'sharing a plan returns the creator''s WhatsApp number');
select lives_ok($$ update public.saved_plans set notes = 'Sunset instead'
  where id = 'aaaaaaaa-5555-0000-0000-000000000001' $$, 'a customer can edit their plan''s notes');
select is((select estimated_total_inr from public.saved_plans where id = 'aaaaaaaa-5555-0000-0000-000000000001'),
  29500, 'editing notes keeps the estimate');
reset role;

-- The creator deletes the package: plans stay readable from their snapshot.
delete from public.packages where id = 'cccccccc-3333-0000-0000-000000000001';
select is((select count(*) from public.saved_plans where package_id is null and snapshot->'package'->>'name' = 'Classic')::int,
  2, 'plans survive when the creator deletes the package');

select is((select count(*) from public.contact_events where user_id = 'a1111111-1111-1111-1111-111111111111')::int,
  3, 'calls, WhatsApp taps and plan shares are logged');
select is((select popularity from public.creator_profiles where id = 'cccccccc-0000-0000-0000-000000000001'),
  6, 'saves and contacts raise popularity');

-- Customer B cannot see A's data; suspended S cannot act ------------------------------------
select pg_temp.act_as('b2222222-2222-2222-2222-222222222222');
select is((select count(*) from public.saved_plans)::int + (select count(*) from public.saved_creators)::int, 0,
  'plans and saves are private to their owner');
select throws_ok($$ select public.share_plan('aaaaaaaa-5555-0000-0000-000000000001') $$, 'P0002', null,
  'nobody else can share someone''s plan');
reset role;

select pg_temp.act_as('e5555555-5555-5555-5555-555555555555');
select throws_ok($$ select public.reveal_creator_contact('cccccccc-0000-0000-0000-000000000001', 'call') $$,
  '42501', null, 'suspended accounts cannot reveal numbers');
reset role;

select * from finish();
rollback;
