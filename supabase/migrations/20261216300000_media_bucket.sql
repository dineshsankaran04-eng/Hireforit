-- Image storage in Supabase Storage (founder decision, 16 Dec 2026: the site runs on
-- Vercel, where the Cloudflare R2 binding isn't available).
--
-- One public bucket, "media", holding the same keys as before
-- (<kind>/<owner id>/<uuid>-d|t.webp|jpg). Anyone can read a file by its URL, like
-- the public R2 bucket. Nobody writes through the API: there are no insert, update or
-- delete policies on storage.objects for this bucket, so only the server's service
-- role (lib/media/store.ts), after its own checks, can add or remove files.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 4 * 1024 * 1024, array['image/webp', 'image/jpeg'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;
