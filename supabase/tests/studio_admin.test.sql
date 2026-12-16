-- Tests for Milestone 7 (Studio analytics, admin moderation and the audit log). Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(56);

delete from auth.users where email like '%@demo.test';

-- Admin M; customers A, B, C; creator R (published) and creator X (draft).
insert into auth.users (id, email, raw_user_meta_data) values
  ('a0000000-0000-0000-0000-00000000000a', 'm@test.local', '{"full_name":"Meera Admin"}'),
  ('a1111111-1111-1111-1111-111111111111', 'a@test.local', '{"full_name":"Asha Kumar"}'),
  ('b2222222-2222-2222-2222-222222222222', 'b@test.local', '{"full_name":"Bala"}'),
  ('b3333333-3333-3333-3333-333333333333', 'c@test.local', '{"full_name":"Chitra"}'),
  ('c3333333-3333-3333-3333-333333333333', 'r@test.local', '{"full_name":"Ravi"}'),
  ('d4444444-4444-4444-4444-444444444444', 'x@test.local', '{"full_name":"Xavier"}');
update public.profiles set is_admin = true where id = 'a0000000-0000-0000-0000-00000000000a';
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
insert into public.portfolio_items (id, creator_id, image_path, thumb_path, width, height, sort_order)
  select ('cccccccc-1111-0000-0000-00000000000' || n)::uuid, 'cccccccc-0000-0000-0000-000000000001',
         'portfolio/cccccccc-0000-0000-0000-000000000001/00000000-0000-0000-0000-00000000000' || n || '-d.webp',
         'portfolio/cccccccc-0000-0000-0000-000000000001/00000000-0000-0000-0000-00000000000' || n || '-t.webp',
         1600, 1200, n from generate_series(1, 4) n;
insert into public.services (id, creator_id, name, slug, starting_price_inr, status) values
  ('cccccccc-2222-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000001', 'Pre-wedding shoot',
   'pre-wedding-shoot', 20000, 'published');
insert into public.packages (service_id, name, price_inr) values
  ('cccccccc-2222-0000-0000-000000000001', 'Classic', 20000);
update public.creator_profiles set status = 'published' where id = 'cccccccc-0000-0000-0000-000000000001';

create or replace function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- Customer A shares an experience with a photo; B and C report it ------------------------------
select pg_temp.act_as('a1111111-1111-1111-1111-111111111111');
insert into public.experiences (id, creator_id, title, body, rating, consent_at)
  values ('eeeeeeee-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000001', 'Great shoot',
          'They captured every candid moment beautifully.', 4, now());
insert into public.experience_photos (experience_id, image_path, thumb_path, width, height)
  values ('eeeeeeee-0000-0000-0000-000000000001',
          'experiences/eeeeeeee-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000001-d.webp',
          'experiences/eeeeeeee-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000001-t.webp', 1200, 900);
reset role;
select pg_temp.act_as('b2222222-2222-2222-2222-222222222222');
select public.report_content('experience', 'eeeeeeee-0000-0000-0000-000000000001', 'spam');
reset role;
select pg_temp.act_as('b3333333-3333-3333-3333-333333333333');
select public.report_content('experience', 'eeeeeeee-0000-0000-0000-000000000001', 'fake', 'Never happened');
select public.report_content('portfolio_item', 'cccccccc-1111-0000-0000-000000000001', 'offensive');
reset role;

-- Analytics ---------------------------------------------------------------------------------------
set local role anon;
select throws_ok($$ select count(*) from public.analytics_events $$, '42501', null, 'visitors cannot read analytics');
select throws_ok($$ select public.record_creator_view('cccccccc-0000-0000-0000-000000000001', 'profile_view', repeat('a', 32)) $$,
  '42501', null, 'visitors cannot record views directly');
select throws_ok($$ select public.admin_stats() $$, '42501', null, 'visitors cannot call admin functions');
reset role;

select pg_temp.act_as('a1111111-1111-1111-1111-111111111111');
select throws_ok($$ select public.record_creator_view('cccccccc-0000-0000-0000-000000000001', 'profile_view', repeat('a', 32)) $$,
  '42501', null, 'signed-in people cannot record views directly');
reset role;

set local role service_role;
select ok(public.record_creator_view('cccccccc-0000-0000-0000-000000000001', 'profile_view', repeat('a', 32)),
  'the server records a view');
select ok(not public.record_creator_view('cccccccc-0000-0000-0000-000000000001', 'profile_view', repeat('a', 32)),
  'the same viewer counts once a day');
select ok(public.record_creator_view('cccccccc-0000-0000-0000-000000000001', 'profile_view', repeat('b', 32)),
  'another viewer counts');
select ok(public.record_creator_view('cccccccc-0000-0000-0000-000000000001', 'portfolio_view', repeat('a', 32)),
  'portfolio views count separately');
select ok(not public.record_creator_view('dddddddd-0000-0000-0000-000000000001', 'profile_view', repeat('a', 32)),
  'views of draft creators are ignored');
select ok(not public.record_creator_view('cccccccc-0000-0000-0000-000000000001', 'contact', repeat('a', 32)),
  'unknown events are ignored');
reset role;
insert into public.contact_events (creator_id, channel) values
  ('cccccccc-0000-0000-0000-000000000001', 'call'), ('cccccccc-0000-0000-0000-000000000001', 'whatsapp');

select pg_temp.act_as('c3333333-3333-3333-3333-333333333333');
select results_eq($$ select profile_views, portfolio_views, call_taps, whatsapp_taps, experiences from public.creator_stats(30) $$,
  $$ values (2, 1, 1, 1, 1) $$, 'creators see their own numbers');
select is((select jsonb_array_length(daily) from public.creator_stats(30)), 30, 'the chart has one point per day');
select is((select jsonb_array_length(daily) from public.creator_stats(500)), 90, 'the period is capped at 90 days');
select is((select count(*) from public.analytics_events)::int, 0, 'creators cannot read raw view rows');
reset role;

select pg_temp.act_as('a1111111-1111-1111-1111-111111111111');
select is((select count(*) from public.creator_stats(30))::int, 0, 'people without a creator profile get no stats');
select throws_ok($$ select public.admin_stats() $$, '42501', null, 'non-admins cannot read admin stats');
select throws_ok($$ select public.admin_set_experience_status('eeeeeeee-0000-0000-0000-000000000001', 'hidden') $$,
  '42501', null, 'non-admins cannot moderate');
select throws_ok($$ select public.admin_set_account_status('b2222222-2222-2222-2222-222222222222', true) $$,
  '42501', null, 'non-admins cannot suspend accounts');
select is((select count(*) from public.admin_audit_logs)::int, 0, 'non-admins cannot read the audit log');
select throws_ok($$ select public.write_audit('x.y', 'test', null, null, null, null) $$,
  '42501', null, 'the audit helper is not callable from the API');
select throws_ok($$ insert into public.admin_audit_logs (action, target_type) values ('fake.entry', 'test') $$,
  '42501', null, 'nobody inserts audit rows directly');
reset role;

-- Admin --------------------------------------------------------------------------------------------
select pg_temp.act_as('a0000000-0000-0000-0000-00000000000a');
select results_eq($$ select open_reports, experiences_published, creators_published from public.admin_stats() $$,
  $$ values (3, 1, 1) $$, 'admins see site totals');
select results_eq($$ select target_type, report_count, title from public.admin_list_reports(true, 50) order by report_count desc $$,
  $$ values ('experience'::text, 2, 'Great shoot'::text), ('portfolio_item'::text, 1, null::text) $$,
  'reports are grouped by what they are about');
select is((select link from public.admin_list_reports(true, 50) where target_type = 'experience'),
  '/experiences/eeeeeeee-0000-0000-0000-000000000001', 'each report group links to the content');
select is((select email from public.admin_list_users('asha', 50, 0)), 'a@test.local', 'admins search people by name');
select is((select count(*) from public.admin_list_users('100%_', 50, 0))::int, 0, 'search wildcards are escaped');

select lives_ok($$ select public.admin_set_experience_status('eeeeeeee-0000-0000-0000-000000000001', 'hidden', 'Looks fake') $$,
  'admins hide an experience');
select is((select status from public.experiences where id = 'eeeeeeee-0000-0000-0000-000000000001'), 'hidden',
  'the experience is hidden');
select is((select count(*) from public.reports where target_type = 'experience' and status = 'actioned')::int, 2,
  'its reports are marked actioned');
select is((select note from public.admin_audit_logs where action = 'experience.hidden'), 'Looks fake',
  'the action is in the audit log with its note');
select lives_ok($$ select public.admin_set_experience_status('eeeeeeee-0000-0000-0000-000000000001', 'published') $$,
  'admins restore an experience');
select results_eq($$ select status, report_count from public.experiences where id = 'eeeeeeee-0000-0000-0000-000000000001' $$,
  $$ values ('published'::text, 0) $$, 'restoring resets the report count');
select throws_ok($$ select public.admin_set_experience_status('eeeeeeee-0000-0000-0000-000000000001', 'deleted') $$,
  '22023', null, 'unknown statuses are refused');

select is((select image_path from public.admin_remove_experience_photo((select id from public.experience_photos limit 1), null)),
  'experiences/eeeeeeee-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000001-d.webp',
  'removing a photo returns its files for deletion');
select is((select count(*) from public.experience_photos)::int, 0, 'the photo is gone');

select is(public.admin_resolve_reports('portfolio_item', 'cccccccc-1111-0000-0000-000000000001', 'dismissed', 'Fine'), 1,
  'admins keep reported content and close its reports');
select is((select status from public.portfolio_items where id = 'cccccccc-1111-0000-0000-000000000001'), 'published',
  'kept content stays up');
select lives_ok($$ select public.admin_set_portfolio_item_status('cccccccc-1111-0000-0000-000000000001', 'hidden') $$,
  'admins hide a portfolio image');
select is((select count(*) from public.reports where status = 'open')::int, 0, 'all reports are now closed');

select throws_ok($$ select public.admin_set_account_status('a0000000-0000-0000-0000-00000000000a', true) $$,
  '42501', null, 'admins cannot suspend themselves');
select lives_ok($$ select public.admin_set_account_status('c3333333-3333-3333-3333-333333333333', true, 'Spam') $$,
  'admins suspend an account');
select is((select status from public.creator_profiles where id = 'cccccccc-0000-0000-0000-000000000001'), 'suspended',
  'the account''s creator profile is suspended too');
select lives_ok($$ select public.admin_set_account_status('c3333333-3333-3333-3333-333333333333', false) $$,
  'admins restore an account');
select is((select status from public.creator_profiles where id = 'cccccccc-0000-0000-0000-000000000001'), 'draft',
  'a restored creator profile comes back as a draft');

select lives_ok($$ select public.admin_save_category('Florists', 'florists', 'flower', 50, true) $$,
  'admins add a category');
select throws_ok($$ select public.admin_save_city('Bad', 'State', 'Not A Slug', 0, true) $$,
  '23514', null, 'slugs are checked');
select lives_ok($$ select public.admin_save_city('Chennai', 'Tamil Nadu', 'chennai', 1, false, (select id from public.cities where slug = 'chennai')) $$,
  'admins switch a city off');

select throws_ok($$ update public.admin_audit_logs set note = 'changed' $$, '42501', null,
  'the audit log cannot be edited, even by admins');
select is((select count(*) from public.admin_audit_logs where admin_id = 'a0000000-0000-0000-0000-00000000000a')::int, 11,
  'every admin change wrote one audit entry');
reset role;

-- Notifications for the people affected
select pg_temp.act_as('a1111111-1111-1111-1111-111111111111');
select is((select array_agg(type order by created_at, type) from public.notifications),
  array['experience_hidden', 'experience_restored', 'photo_removed'], 'the author hears about each decision');
reset role;

-- Deleting your own creator profile ----------------------------------------------------------------
select pg_temp.act_as('c3333333-3333-3333-3333-333333333333');
select is((select count(*) from public.my_media_files(false))::int, 9,
  'a creator''s files are listed for deletion (avatar and portfolio)');
select ok((select bool_and(folder_id = 'cccccccc-0000-0000-0000-000000000001') from public.my_media_files(false)),
  'each file is listed with its creator folder');
reset role;
select pg_temp.act_as('a0000000-0000-0000-0000-00000000000a');
select public.admin_set_creator_status('cccccccc-0000-0000-0000-000000000001', true);
reset role;
select pg_temp.act_as('c3333333-3333-3333-3333-333333333333');
select throws_ok($$ select public.delete_my_creator_profile() $$, '42501', null,
  'a suspended profile cannot be deleted by its owner');
reset role;
select pg_temp.act_as('a1111111-1111-1111-1111-111111111111');
select throws_ok($$ select public.delete_my_creator_profile() $$, 'P0002', null,
  'people without a creator profile have nothing to delete');
reset role;
select pg_temp.act_as('d4444444-4444-4444-4444-444444444444');
select lives_ok($$ select public.delete_my_creator_profile() $$, 'creators delete their own profile');
reset role;
select is((select count(*) from public.creator_profiles where id = 'dddddddd-0000-0000-0000-000000000001')::int, 0,
  'the profile is gone');

select * from finish();
rollback;
