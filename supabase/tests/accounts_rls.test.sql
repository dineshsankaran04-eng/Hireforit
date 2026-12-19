-- RLS tests for Milestone 2 tables. Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(25);

-- Start from an empty app (local demo data is removed inside this rolled-back transaction).
delete from auth.users where email like '%@demo.test';

-- Test identities ----------------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'customer@test.local', '{"full_name":"Asha Customer"}'),
  ('22222222-2222-2222-2222-222222222222', 'creator@test.local', '{"name":"Ravi Creator"}'),
  ('33333333-3333-3333-3333-333333333333', 'admin@test.local', '{}'),
  ('44444444-4444-4444-4444-444444444444', 'suspended@test.local', '{}');

update public.profiles set is_admin = true where id = '33333333-3333-3333-3333-333333333333';
update public.profiles set status = 'suspended' where id = '44444444-4444-4444-4444-444444444444';
insert into public.creator_profiles (owner_id, display_name, slug, status) values
  ('22222222-2222-2222-2222-222222222222', 'Ravi Studio', 'ravi-studio', 'draft');

create or replace function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- Signup trigger -----------------------------------------------------------
select is((select full_name from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'Asha Customer', 'new account gets a profile with its full name');
select is((select full_name from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  'Ravi Creator', 'Google-style "name" metadata is used too');

-- Anonymous visitor ----------------------------------------------------------
set local role anon;
select throws_ok($$ select count(*) from public.profiles $$, '42501', null, 'anon cannot read profiles');
select ok((select count(*) from public.categories) >= 10, 'anon can read categories');
select ok((select count(*) from public.cities) >= 12, 'anon can read cities');
select is((select count(*) from public.creator_profiles where status <> 'published')::int, 0, 'anon cannot see draft creator profiles');
select throws_ok($$ insert into public.categories (name, slug) values ('X', 'x') $$, '42501', null,
  'anon cannot add categories');
reset role;

-- Customer ---------------------------------------------------------------------
select pg_temp.act_as('11111111-1111-1111-1111-111111111111');
select is((select count(*) from public.profiles)::int, 1, 'customer sees only their own profile');
select lives_ok($$ update public.profiles set full_name = 'Asha K' where id = auth.uid() $$,
  'customer can rename themselves');
select throws_ok($$ update public.profiles set is_admin = true where id = auth.uid() $$, '42501', null,
  'customer cannot make themselves admin');
select throws_ok($$ update public.profiles set status = 'active' where id = auth.uid() $$, '42501', null,
  'customer cannot change their status');
update public.profiles set full_name = 'Hacked' where id = '22222222-2222-2222-2222-222222222222';
select is((select count(*) from public.profiles where full_name = 'Hacked')::int, 0,
  'customer cannot edit another profile');
select lives_ok($$ insert into public.user_interests (user_id, category_id)
  select auth.uid(), id from public.categories where slug = 'photographers' $$, 'customer can add an interest');
select throws_ok($$ insert into public.user_interests (user_id, category_id)
  select '22222222-2222-2222-2222-222222222222', id from public.categories where slug = 'muralists' $$,
  '42501', null, 'customer cannot add interests for someone else');
select throws_ok($$ insert into public.creator_profiles (owner_id, display_name, slug)
  values ('22222222-2222-2222-2222-222222222222', 'Fake', 'fake-ravi') $$, '42501', null,
  'customer cannot create a creator profile for someone else');
select throws_ok($$ insert into public.creator_profiles (owner_id, display_name, slug)
  values (auth.uid(), 'Admin', 'admin') $$, '23514', null, 'reserved slugs are rejected');
select throws_ok($$ insert into public.categories (name, slug) values ('X', 'x') $$, '42501', null,
  'customer cannot add categories');
reset role;

-- Creator ------------------------------------------------------------------------
select pg_temp.act_as('22222222-2222-2222-2222-222222222222');
select is((select count(*) from public.creator_profiles where status <> 'published')::int, 1, 'creator sees their own draft');
select lives_ok($$ update public.creator_profiles set display_name = 'Ravi Photos' where owner_id = auth.uid() $$,
  'creator can edit their profile');
select throws_ok($$ update public.creator_profiles set status = 'suspended' where owner_id = auth.uid() $$,
  '42501', null, 'creator cannot set their own profile to suspended');
reset role;

-- Admin ----------------------------------------------------------------------------
select pg_temp.act_as('33333333-3333-3333-3333-333333333333');
select ok((select count(*) from public.profiles) >= 4, 'admin can read all profiles');
select throws_ok($$ insert into public.categories (name, slug) values ('Tattoo artists', 'tattoo-artists') $$,
  '42501', null, 'admins add categories only through the audited function');
select lives_ok($$ select public.admin_save_category('Tattoo artists', 'tattoo-artists', null, 0, true) $$,
  'admin can add categories through the audited function');
reset role;

-- Suspended user ----------------------------------------------------------------------
select pg_temp.act_as('44444444-4444-4444-4444-444444444444');
update public.profiles set full_name = 'Still here' where id = auth.uid();
select is((select full_name from public.profiles where id = auth.uid()), null,
  'suspended user cannot edit their profile');
reset role;

-- Rate limiter is not callable by users -------------------------------------------------
select pg_temp.act_as('11111111-1111-1111-1111-111111111111');
select throws_ok($$ select public.rate_limit_hit('x', 1, 60) $$, '42501', null,
  'users cannot call the rate limiter');
reset role;

select * from finish();
rollback;
