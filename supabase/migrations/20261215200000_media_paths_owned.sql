-- Security fix (audit 15 Dec 2026, finding H1): image paths must point into the row
-- owner's own folder. Creators can write these columns through the Data API, and Studio
-- deletes "the old file" by its stored path, so a foreign path could delete or reuse
-- another creator's image. Keys look like <kind>/<creator id>/<uuid>-<d|t>.<webp|jpg>
-- (lib/media/keys.ts).

alter table public.creator_profiles
  add constraint creator_profiles_avatar_path_owned
  check (avatar_path is null or avatar_path ~ ('^avatars/' || id::text || '/[0-9a-f-]{36}-d\.(webp|jpg)$'));

alter table public.services
  add constraint services_cover_path_owned
  check (cover_path is null or cover_path ~ ('^services/' || creator_id::text || '/[0-9a-f-]{36}-d\.(webp|jpg)$'));

alter table public.portfolio_items
  add constraint portfolio_items_paths_owned
  check (image_path ~ ('^portfolio/' || creator_id::text || '/[0-9a-f-]{36}-d\.(webp|jpg)$')
     and thumb_path ~ ('^portfolio/' || creator_id::text || '/[0-9a-f-]{36}-t\.(webp|jpg)$'));
