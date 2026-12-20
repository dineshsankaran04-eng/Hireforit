# Unclaimed listings

Added 20 Dec 2026 to seed Chennai with real creators before they join.

## What a listing shows

Name, categories, area, the starting price shown on the source page, and a "See their work" link to the
creator's own public page (WeddingWire, WeddingBazaar or Instagram). No photos and no phone numbers are copied.
The page says it hasn't been claimed or verified, has no Call/WhatsApp buttons, is `noindex`, and ranks after
real members in search. Cards show an "Unclaimed" badge.

Each listing is owned by a placeholder account `<slug>@unclaimed.invalid` that can never sign in.

## Loading listings

Run `supabase/listings/2026-12-20-chennai-unclaimed.sql` in the Supabase SQL editor after the
`20261220100000_unclaimed_listings.sql` migration. It skips slugs that already exist.

## Handling requests (SQL editor, signed in as an admin, or any admin session)

```sql
select * from public.admin_list_listing_requests();
-- Claim: first check it's them (a message from the Instagram account or the number on their public page).
select public.admin_approve_claim('<request id>', 'checked via Instagram DM');
-- Removal: hides the listing everywhere.
select public.admin_remove_listing('<request id>', 'asked by owner');
```

In the SQL editor (no signed-in user) `require_admin()` refuses; run these as postgres with
`select set_config('request.jwt.claims', '{"sub":"<your admin user id>"}', true);` in the same transaction,
or update the rows directly as the database owner.

To remove every listing that hasn't been claimed: `delete from auth.users where email like '%@unclaimed.invalid';`
