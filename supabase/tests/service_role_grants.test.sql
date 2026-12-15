begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

select ok(has_function_privilege('service_role', 'public.is_admin()', 'execute'),
  'service role can run is_admin (used by the profiles guard trigger)');
select ok(has_function_privilege('service_role', 'public.creator_publish_gaps(uuid)', 'execute'),
  'service role can run creator_publish_gaps (used by the publish check)');

set local role service_role;
select lives_ok(
  $$update public.profiles set onboarded_at = onboarded_at where true$$,
  'service role can update profiles');

select * from finish();
rollback;
