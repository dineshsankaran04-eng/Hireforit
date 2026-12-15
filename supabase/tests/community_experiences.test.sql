-- Tests for Milestone 6 (community experiences, reports, notifications). Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(38);

delete from auth.users where email like '%@demo.test';

-- Customers A, B, C, D; creator R (published) and creator X (draft).
insert into auth.users (id, email, raw_user_meta_data) values
  ('a1111111-1111-1111-1111-111111111111', 'a@test.local', '{"full_name":"Asha Kumar"}'),
  ('b2222222-2222-2222-2222-222222222222', 'b@test.local', '{"full_name":"Bala"}'),
  ('b3333333-3333-3333-3333-333333333333', 'c@test.local', '{"full_name":"Chitra"}'),
  ('b4444444-4444-4444-4444-444444444444', 'd@test.local', '{"full_name":"Dev"}'),
  ('c3333333-3333-3333-3333-333333333333', 'r@test.local', '{"full_name":"Ravi"}'),
  ('d4444444-4444-4444-4444-444444444444', 'x@test.local', '{"full_name":"Xavier"}');
insert into public.creator_profiles (id, owner_id, display_name, slug, bio, city_id, contact_phone,
    starting_price_inr, specialties, avatar_path) values
  ('cccccccc-0000-0000-0000-000000000001', 'c3333333-3333-3333-3333-333333333333', 'Ravi Lens', 'ravi-lens',
   'Candid wedding photographer based in Chennai.', (select id from public.cities where slug = 'chennai'),
   '+919800000001', 20000, '{Candid}',
   'avatars/cccccccc-0000-0000-0000-000000000001/00000000-0000-0000-0000-00000000000c-d.webp'),
  ('dddddddd-0000-0000-0000-000000000001', 'd4444444-4444-4444-4444-444444444444', 'Xavier Draft', 'xavier-draft',
   null, null, null, null, '{}', null);
insert into public.creator_categories (creator_id, category_id)
  select 'cccccccc-0000-0000-0000-000000000001', id from public.categories where slug = 'photographers';
insert into public.portfolio_items (creator_id, image_path, thumb_path, width, height, sort_order)
  select 'cccccccc-0000-0000-0000-000000000001',
         'portfolio/cccccccc-0000-0000-0000-000000000001/00000000-0000-0000-0000-00000000000' || n || '-d.webp',
         'portfolio/cccccccc-0000-0000-0000-000000000001/00000000-0000-0000-0000-00000000000' || n || '-t.webp',
         1600, 1200, n from generate_series(1, 3) n;
insert into public.services (id, creator_id, name, slug, starting_price_inr, status) values
  ('cccccccc-2222-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000001', 'Pre-wedding shoot',
   'pre-wedding-shoot', 20000, 'published');
insert into public.packages (service_id, name, price_inr) values
  ('cccccccc-2222-0000-0000-000000000001', 'Classic', 20000);
insert into public.services (id, creator_id, name, slug, starting_price_inr, status) values
  ('dddddddd-2222-0000-0000-000000000001', 'dddddddd-0000-0000-0000-000000000001', 'Other service',
   'other-service', 1000, 'draft');
update public.creator_profiles set status = 'published' where id = 'cccccccc-0000-0000-0000-000000000001';

create or replace function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

select is(public.public_author_name('Asha Kumar'), 'Asha K.', 'public names show the first name and an initial');
select is(public.public_author_name('Bala'), 'Bala', 'single names stay as they are');

-- Visitors ------------------------------------------------------------------------------------
set local role anon;
select throws_ok($$ insert into public.experiences (creator_id, title, body, consent_at)
  values ('cccccccc-0000-0000-0000-000000000001', 'Hello there', 'A long enough experience body text.', now()) $$,
  '42501', null, 'visitors cannot post experiences');
select throws_ok($$ select public.report_content('creator', 'cccccccc-0000-0000-0000-000000000001', 'spam') $$,
  '42501', null, 'visitors cannot report');
select throws_ok($$ select count(*) from public.notifications $$, '42501', null, 'visitors have no notifications');
reset role;

-- Customer A posts ----------------------------------------------------------------------------
select pg_temp.act_as('a1111111-1111-1111-1111-111111111111');
select lives_ok($$ insert into public.experiences (id, creator_id, service_id, title, body, rating, consent_at)
  values ('eeeeeeee-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000001',
          'cccccccc-2222-0000-0000-000000000001', 'Great shoot', 'They captured every candid moment beautifully.',
          5, now()) $$, 'a customer posts an experience about a public creator');
select is((select author_id from public.experiences where id = 'eeeeeeee-0000-0000-0000-000000000001'),
  'a1111111-1111-1111-1111-111111111111'::uuid, 'the author is always the signed-in person');
select throws_ok($$ insert into public.experiences (author_id, creator_id, title, body, consent_at)
  values ('b2222222-2222-2222-2222-222222222222', 'cccccccc-0000-0000-0000-000000000001', 'Fake one',
          'Posting as somebody else should fail.', now()) $$,
  '42501', null, 'nobody can post as someone else');
select throws_ok($$ insert into public.experiences (creator_id, title, body, consent_at)
  values ('dddddddd-0000-0000-0000-000000000001', 'Draft creator', 'Draft creators cannot be reviewed yet.', now()) $$,
  'P0002', null, 'draft creators cannot be tagged');
select throws_ok($$ insert into public.experiences (creator_id, service_id, title, body, consent_at)
  values ('cccccccc-0000-0000-0000-000000000001', 'dddddddd-2222-0000-0000-000000000001', 'Wrong service',
          'This service belongs to another creator.', now()) $$,
  'P0002', null, 'the service must belong to the tagged creator');
select throws_ok($$ insert into public.experiences (creator_id, title, body)
  values ('cccccccc-0000-0000-0000-000000000001', 'No consent', 'Consent is required to post this.') $$,
  '23502', null, 'consent is required');
select throws_ok($$ insert into public.experiences (creator_id, title, body, consent_at)
  values ('cccccccc-0000-0000-0000-000000000001', 'Second one', 'A second experience about the same creator.', now()) $$,
  '23505', null, 'one live experience per person per creator');
select throws_ok($$ update public.experiences set status = 'published', report_count = 0
  where id = 'eeeeeeee-0000-0000-0000-000000000001' $$, '42501', null, 'authors cannot change status');
select lives_ok($$ update public.experiences set title = 'Great pre-wedding shoot'
  where id = 'eeeeeeee-0000-0000-0000-000000000001' $$, 'authors can edit their experience');

-- Photos
select throws_ok($$ insert into public.experience_photos (experience_id, image_path, thumb_path, width, height)
  values ('eeeeeeee-0000-0000-0000-000000000001',
          'portfolio/cccccccc-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000001-d.webp',
          'portfolio/cccccccc-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000001-t.webp', 10, 10) $$,
  '23514', null, 'photo paths must be in the experience folder');
select lives_ok($$ insert into public.experience_photos (experience_id, image_path, thumb_path, width, height)
  select 'eeeeeeee-0000-0000-0000-000000000001',
         'experiences/eeeeeeee-0000-0000-0000-000000000001/00000000-0000-0000-0000-00000000000' || n || '-d.webp',
         'experiences/eeeeeeee-0000-0000-0000-000000000001/00000000-0000-0000-0000-00000000000' || n || '-t.webp',
         1200, 900 from generate_series(1, 6) n $$, 'authors add up to 6 photos');
select throws_ok($$ insert into public.experience_photos (experience_id, image_path, thumb_path, width, height)
  values ('eeeeeeee-0000-0000-0000-000000000001',
          'experiences/eeeeeeee-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000007-d.webp',
          'experiences/eeeeeeee-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000007-t.webp', 10, 10) $$,
  '23514', null, 'a seventh photo is refused');
select throws_ok($$ select public.report_content('experience', 'eeeeeeee-0000-0000-0000-000000000001', 'spam') $$,
  'P0002', null, 'authors cannot report their own experience');
reset role;

-- Creator R -------------------------------------------------------------------------------------
select pg_temp.act_as('c3333333-3333-3333-3333-333333333333');
select is((select count(*) from public.notifications where type = 'experience_tagged')::int, 1,
  'the tagged creator is notified');
select lives_ok($$ update public.notifications set read_at = now() $$, 'creators mark notifications read');
select throws_ok($$ update public.notifications set payload = '{}' $$, '42501', null,
  'notification contents cannot be changed');
select throws_ok($$ insert into public.experiences (creator_id, title, body, consent_at)
  values ('cccccccc-0000-0000-0000-000000000001', 'About me', 'Reviewing my own profile is not allowed.', now()) $$,
  '42501', null, 'creators cannot post about their own profile');
select is((select count(*) from public.experiences where id = 'eeeeeeee-0000-0000-0000-000000000001')::int, 1,
  'creators can read experiences that tag them');
reset role;

-- Customer B ------------------------------------------------------------------------------------
select pg_temp.act_as('b2222222-2222-2222-2222-222222222222');
select is((select count(*) from public.notifications)::int, 0, 'people only see their own notifications');
update public.experiences set title = 'Hijacked' where id = 'eeeeeeee-0000-0000-0000-000000000001';
select is((select title from public.experiences where id = 'eeeeeeee-0000-0000-0000-000000000001'),
  'Great pre-wedding shoot', 'others cannot edit an experience');
select throws_ok($$ insert into public.experience_photos (experience_id, image_path, thumb_path, width, height)
  values ('eeeeeeee-0000-0000-0000-000000000001',
          'experiences/eeeeeeee-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000009-d.webp',
          'experiences/eeeeeeee-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000009-t.webp', 10, 10) $$,
  '42501', null, 'others cannot add photos');
select is(public.report_content('experience', 'eeeeeeee-0000-0000-0000-000000000001', 'fake', 'Never happened'),
  true, 'a customer reports an experience');
select is(public.report_content('experience', 'eeeeeeee-0000-0000-0000-000000000001', 'spam'), false,
  'reporting twice counts once');
select throws_ok($$ insert into public.reports (target_type, target_id, reason)
  values ('creator', 'cccccccc-0000-0000-0000-000000000001', 'spam') $$, '42501', null,
  'reports are only written through report_content');
reset role;

select is((select status from public.experiences where id = 'eeeeeeee-0000-0000-0000-000000000001'), 'published',
  'one report does not hide an experience');
select is((select count(*) from public.explore_feed() where kind = 'experience')::int, 6,
  'experience photos appear in Explore');

-- Two more people report (one of them reports a photo): hidden after 3 distinct reporters.
select pg_temp.act_as('b3333333-3333-3333-3333-333333333333');
select public.report_content('experience', 'eeeeeeee-0000-0000-0000-000000000001', 'offensive');
reset role;
select pg_temp.act_as('b4444444-4444-4444-4444-444444444444');
select public.report_content('experience_photo',
  (select id from public.experience_photos where experience_id = 'eeeeeeee-0000-0000-0000-000000000001' limit 1),
  'privacy');
reset role;

select is((select status from public.experiences where id = 'eeeeeeee-0000-0000-0000-000000000001'), 'hidden',
  'three different reporters hide an experience');
select is((select count(*) from public.notifications
  where user_id = 'a1111111-1111-1111-1111-111111111111' and type = 'experience_hidden')::int, 1,
  'the author is told it was hidden');
select is((select count(*) from public.explore_feed() where kind = 'experience')::int, 0,
  'hidden experiences leave Explore');

set local role anon;
select is((select count(*) from public.experiences)::int, 0, 'visitors no longer see it');
select is((select count(*) from public.experience_detail('eeeeeeee-0000-0000-0000-000000000001'))::int, 0,
  'visitors get no detail for it');
reset role;

select pg_temp.act_as('a1111111-1111-1111-1111-111111111111');
select is((select status from public.experience_detail('eeeeeeee-0000-0000-0000-000000000001')), 'hidden',
  'the author still sees it, marked hidden');
select lives_ok($$ update public.experiences set deleted_at = now()
  where id = 'eeeeeeee-0000-0000-0000-000000000001' $$, 'authors can delete their experience');
reset role;

select * from finish();
rollback;
