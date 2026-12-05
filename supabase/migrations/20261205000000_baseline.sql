-- Baseline migration (Milestone 1).
-- Sets up shared helpers that every later table uses. Tables arrive in Milestone 2+.
-- Workflow: docs/DATABASE.md "Migrations".

create extension if not exists "pgcrypto" with schema extensions;   -- gen_random_uuid()
create extension if not exists "pg_trgm" with schema extensions;    -- fuzzy name search (Milestone 4)
create extension if not exists "unaccent" with schema extensions;   -- accent-insensitive search

-- Keeps updated_at current on any table that adds this trigger.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

comment on function public.set_updated_at() is
  'Trigger helper: sets updated_at = now() on UPDATE. Attach with: create trigger ... before update ... execute function public.set_updated_at();';

-- Reminder: every table created in later migrations must run
--   alter table <name> enable row level security;
-- and define explicit policies (docs/DATABASE.md section 5). CI checks this from Milestone 2.
