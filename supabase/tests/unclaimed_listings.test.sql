-- Tests for unclaimed listings (claim and removal requests). Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

-- Admin M, customer A (will claim), creator R (already has a profile); listings L1 and L2.
insert into auth.users (id, email, raw_user_meta_data) values
  ('a0000000-0000-0000-0000-00000000000a', 'm@test.local', '{"full_name":"Meera Admin"}'),
  ('a1111111-1111-1111-1111-111111111111', 'a@test.local', '{"full_name":"Asha"}'),
  ('c3333333-3333-3333-3333-333333333333', 'r@test.local', '{"full_name":"Ravi"}'),
  ('e1111111-1111-1111-1111-111111111111', 'listing-one@unclaimed.invalid', '{"full_name":"Listing One"}'),
  ('e2222222-2222-2222-2222-222222222222', 'listing-two@unclaimed.invalid', '{"full_name":"Listing Two"}');
update public.profiles set is_admin = true where id = 'a0000000-0000-0000-0000-00000000000a';
insert into public.creator_profiles (id, owner_id, display_name, slug) values
  ('cccccccc-0000-0000-0000-000000000001', 'c3333333-3333-3333-3333-333333333333', 'Ravi Lens', 'ravi-lens');

select throws_ok(
  $$insert into public.creator_profiles (owner_id, display_name, slug, is_unclaimed)
    values ('e1111111-1111-1111-1111-111111111111', 'No Link', 'no-link', true)$$,
  '23514', null, 'an unclaimed listing needs a public link');

insert into public.creator_profiles (id, owner_id, display_name, slug, city_id, is_unclaimed, public_url, source_name)
values
  ('eeeeeeee-0000-0000-0000-000000000001', 'e1111111-1111-1111-1111-111111111111', 'Listing One', 'listing-one',
   (select id from public.cities where slug = 'chennai'), true, 'https://example.com/one', 'WeddingWire'),
  ('eeeeeeee-0000-0000-0000-000000000002', 'e2222222-2222-2222-2222-222222222222', 'Listing Two', 'listing-two',
   (select id from public.cities where slug = 'chennai'), true, 'https://example.com/two', 'Instagram');

select lives_ok(
  $$update public.creator_profiles set status = 'published' where is_unclaimed$$,
  'unclaimed listings publish without photos, services or phone');
select throws_ok(
  $$update public.creator_profiles set status = 'published' where id = 'cccccccc-0000-0000-0000-000000000001'$$,
  '23514', null, 'members still need the full checklist');

create or replace function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;

-- Visitors
set local role anon;
select is((select count(*)::int from public.search_creators(city_slug => 'chennai') where is_unclaimed), 2,
  'search returns unclaimed listings, marked as such');
select is((select public_url from public.creator_profiles where slug = 'listing-one'), 'https://example.com/one',
  'visitors can read the public link');
select lives_ok(
  $$select public.request_listing_change('eeeeeeee-0000-0000-0000-000000000002', 'remove', 'Owner', '9000000000')$$,
  'anyone can ask for removal');
select throws_ok(
  $$select public.request_listing_change('eeeeeeee-0000-0000-0000-000000000001', 'claim', 'Owner', '9000000000')$$,
  '42501', null, 'claiming needs sign-in');
select throws_ok($$select count(*) from public.listing_requests$$, '42501', null, 'visitors cannot read requests');
reset role;

-- Signed in
set local role authenticated;
select pg_temp.act_as('c3333333-3333-3333-3333-333333333333');
select throws_ok(
  $$select public.request_listing_change('eeeeeeee-0000-0000-0000-000000000001', 'claim', 'Ravi', '9000000000')$$,
  '23505', null, 'an existing creator cannot claim a second profile');
select pg_temp.act_as('a1111111-1111-1111-1111-111111111111');
select lives_ok(
  $$select public.request_listing_change('eeeeeeee-0000-0000-0000-000000000001', 'claim', 'Asha', '@asha')$$,
  'a customer can claim');
select throws_ok(
  $$update public.creator_profiles set is_unclaimed = false where id = 'eeeeeeee-0000-0000-0000-000000000001'$$,
  '42501', null, 'nobody can flip the unclaimed flag directly');
select throws_ok($$select public.admin_approve_claim(gen_random_uuid())$$, '42501', null, 'admins only');

-- Admin
select pg_temp.act_as('a0000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.admin_list_listing_requests()), 2, 'admin sees open requests');
select public.admin_approve_claim((select id from public.admin_list_listing_requests() where kind = 'claim'));
select public.admin_remove_listing((select id from public.admin_list_listing_requests() where kind = 'remove'));
reset role;

select is((select owner_id from public.creator_profiles where slug = 'listing-one'),
  'a1111111-1111-1111-1111-111111111111'::uuid, 'approved claim hands the page to the claimer');
select is((select count(*)::int from auth.users where email = 'listing-one@unclaimed.invalid'), 0,
  'the placeholder account is deleted');
select is((select status from public.creator_profiles where slug = 'listing-two'), 'suspended',
  'a removal hides the listing');

select * from finish();
rollback;
