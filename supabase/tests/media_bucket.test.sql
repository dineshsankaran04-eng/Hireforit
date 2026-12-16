-- Tests for the public image bucket (Supabase Storage). Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

select results_eq($$ select public, file_size_limit from storage.buckets where id = 'media' $$,
  $$ values (true, 4194304::bigint) $$, 'the media bucket is public with a 4 MB limit');
select is((select allowed_mime_types from storage.buckets where id = 'media'), array['image/webp', 'image/jpeg'],
  'only WebP and JPEG files are accepted');

insert into auth.users (id, email) values ('a1111111-1111-1111-1111-111111111111', 'a@test.local');

set local role anon;
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('media', 'avatars/x/y-d.webp') $$,
  '42501', null, 'visitors cannot upload files');
reset role;

select set_config('request.jwt.claims', json_build_object('sub', 'a1111111-1111-1111-1111-111111111111', 'role', 'authenticated')::text, true);
set local role authenticated;
select throws_ok($$ insert into storage.objects (bucket_id, name, owner)
  values ('media', 'portfolio/00000000-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000002-d.webp',
          'a1111111-1111-1111-1111-111111111111') $$,
  '42501', null, 'signed-in people cannot upload files directly');
select is((select count(*) from storage.objects where bucket_id = 'media')::int, 0,
  'nothing was written');
reset role;

select * from finish();
rollback;
