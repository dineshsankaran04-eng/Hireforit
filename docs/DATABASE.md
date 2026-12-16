# HireForIt Database

Status: Milestone 3. Built so far (migrations in `supabase/migrations/`): `cities`, `categories`, `profiles`, `user_interests`, `creator_profiles`, `reserved_slugs`, `rate_limits`, `creator_categories`, `portfolio_items`, `services`, `packages`, `package_options`, `service_portfolio_items`. Everything else below is the design for later milestones. RLS tests: `supabase/tests/*.test.sql` (54 checks, run with `npx supabase test db`).

## 1. Conventions

- PostgreSQL on Supabase. Table and column names in `snake_case`, plural tables.
- Primary keys: `id uuid default gen_random_uuid()`.
- Every table has `created_at timestamptz default now()`; mutable tables also have `updated_at` maintained by a trigger.
- Image columns (`*_path`) hold object keys in the Supabase Storage bucket `media` (the same keys earlier stored for R2).
- Soft delete (`deleted_at`) only where content may need to be restored or kept for moderation: creator profiles, portfolio items, services, feedback posts.
- Money stored as whole rupees in `integer` (`starting_price_inr`), displayed as "Starting from ₹X".
- Row Level Security (RLS) is **on for every table**. No table is readable or writable unless a policy allows it.
- Every table also states its **grants** to `anon`, `authenticated` and `service_role` explicitly in its migration. Newer hosted Supabase projects don't grant these by default, so a table without grants returns "permission denied" even when RLS would allow the row (see `20261206100000_explicit_grants.sql`).
- Brief entity `users` is implemented as `profiles`, one row per Supabase `auth.users` account, because Supabase keeps login data in its own protected `auth` schema.

## 2. Entity relationship diagram

```mermaid
erDiagram
  profiles ||--o| creator_profiles : "may have"
  profiles ||--o{ user_interests : picks
  categories ||--o{ user_interests : ""
  creator_profiles ||--o{ creator_categories : ""
  categories ||--o{ creator_categories : ""
  creator_profiles ||--o{ portfolio_items : owns
  creator_profiles ||--o{ services : offers
  services ||--o{ packages : has
  packages ||--o{ package_options : offers
  profiles ||--o{ saved_plans : builds
  packages ||--o{ saved_plans : "based on"
  services ||--o{ service_portfolio_items : shows
  portfolio_items ||--o{ service_portfolio_items : ""
  profiles ||--o{ saved_creators : saves
  creator_profiles ||--o{ saved_creators : ""
  profiles ||--o{ experiences : writes
  experiences ||--o{ experience_photos : has
  creator_profiles ||--o{ experiences : "about"
  services ||--o{ experiences : "about (optional)"
  profiles ||--o{ notifications : receives
  profiles ||--o{ reports : files
  profiles ||--o{ notifications : receives
  creator_profiles ||--o{ contact_events : receives
  creator_profiles ||--o{ analytics_events : receives
  profiles ||--o{ admin_audit_logs : "admin acts"
  cities ||--o{ creator_profiles : "located in"
```

## 3. Tables

| Table | Purpose | Key columns |
|---|---|---|
| `profiles` | One per account | `id` (= auth.users.id), `full_name`, `avatar_path`, `city_id`, `is_admin` bool default false, `status` (active/suspended), `onboarded_at` |
| `creator_profiles` | Public creator page | `id`, `owner_id` → profiles (unique), `display_name`, `slug` unique, `bio`, `city_id`, `contact_phone`, `whatsapp_phone`, `starting_price_inr`, `specialties text[]`, `status` (draft/published/suspended), `published_at`, `search_vector tsvector`, `deleted_at` |
| `categories` | Admin-managed list | `id`, `name`, `slug` unique, `icon_path`, `sort_order`, `is_active` |
| `cities` | Launch locations (founder Q3) | `id`, `name`, `state`, `slug`, `is_active` |
| `creator_categories` | Creator ↔ category | PK (`creator_id`, `category_id`) |
| `user_interests` | Customer interests | PK (`user_id`, `category_id`) |
| `portfolio_items` | Creator images | `id`, `creator_id`, `image_path`, `thumb_path`, `width`, `height`, `caption`, `sort_order`, `status`, `deleted_at` |
| `services` | What a creator offers | `id`, `creator_id`, `name`, `slug` (unique per creator), `description`, `cover_path`, `starting_price_inr`, `duration_minutes` nullable, `status` (draft/published), `deleted_at` |
| `packages` | Tiers within a service | `id`, `service_id`, `name`, `price_inr`, `inclusions text[]`, `sort_order` |
| `package_options` | Planner choices (D4) | `id`, `package_id`, `kind` (duration/addon), `label`, `price_delta_inr` (0 = included), `is_default`, `sort_order` |
| `saved_plans` | A customer's package plan (D4) | `id`, `user_id`, `package_id`, `option_ids uuid[]`, `event_date`, `city_id`, `notes`, `estimated_total_inr` (computed on the server), `shared_at` |
| `service_portfolio_items` | Images linked to a service | PK (`service_id`, `portfolio_item_id`) |
| `saved_creators` | Customer saves | PK (`user_id`, `creator_id`) |
| `experiences` | Customer experiences (built in Milestone 6) | `id`, `author_id` (always the signed-in person), `creator_id` (the one tagged creator), `service_id` nullable (a published service of that creator), `title`, `body`, `rating` 1–5 nullable, `city_id`, `consent_at` not null, `status` (published/hidden/removed; published immediately, D7), `report_count`, `deleted_at` |
| `experience_photos` | Photos on an experience (up to 6) | `id`, `experience_id`, `image_path`, `thumb_path` (inside `experiences/<experience id>/`), `width`, `height`, `sort_order` |
| `reports` | Content reports | `id`, `reporter_id` (set null when the reporter deletes their account), `target_type` (experience/experience_photo/portfolio_item/creator), `target_id`, `reason` (spam/fake/offensive/privacy/other), `details`, `status` (open/actioned/dismissed), `resolved_by`, `resolved_at`; unique (`reporter_id`, `target_type`, `target_id`) |
| `notifications` | In-app inbox | `id`, `user_id`, `type` (experience_tagged/experience_hidden/experience_restored/experience_removed/photo_removed/profile_suspended/profile_restored), `payload jsonb`, `read_at` |
| `contact_events` | Call / WhatsApp clicks | `id`, `creator_id`, `user_id`, `channel` (call/whatsapp/plan_share), `created_at` |
| `analytics_events` | Profile and portfolio views (added, justified by Studio metrics) | `id`, `creator_id`, `event` (profile_view/portfolio_view), `viewer_hash` (keyed daily hash, never an IP or account id), `day` (India date), `created_at`; unique (`creator_id`, `event`, `day`, `viewer_hash`) |
| `admin_audit_logs` | Every admin action | `id`, `admin_id`, `action`, `target_type`, `target_id`, `before jsonb`, `after jsonb`, `note`, `created_at`; insert-only |

Additions beyond the brief's 17 entities, with reasons: `cities` (consistent location search), `service_portfolio_items` (service ↔ image link required by Module 8), `analytics_events` (profile/portfolio views required by Module 11), `package_options` and `saved_plans` (package planner, decision D4). The Explore feed reads a **database view** `explore_images` that unions public portfolio items and photos of public experiences (not granted to API roles; read only through the Explore functions). "Helpful" likes (`post_likes`) and multi-creator tags (`post_tags`) were left out of V1: each experience is about one creator.

## 4. Indexes

- `creator_profiles(slug)` unique; `(status, city_id)`; GIN on `search_vector` (name, bio, specialties, category names) for full-text search; `starting_price_inr`.
- `services(creator_id, status)`, GIN text search on name/description.
- `portfolio_items(creator_id, sort_order)`, `(status, created_at desc, id)` for Explore cursors.
- `experience_photos(experience_id, sort_order)`, `experience_photos(created_at desc, id)`, `experiences(creator_id, created_at desc)` and `(author_id, created_at desc)`, `reports(status, created_at desc)`, `notifications(user_id, created_at desc)` plus a partial index on unread.
- `notifications(user_id, read_at, created_at desc)`.
- `contact_events(creator_id, created_at)`, `analytics_events(creator_id, event, day, viewer_hash)` unique and `(creator_id, day)`, `admin_audit_logs(created_at desc)` and `(target_type, target_id)`.
- `reports(status, created_at)`.

## 5. Row Level Security policies (summary)

Helper SQL functions (security definer, fixed `search_path`): `is_admin()`, `is_active_user()`, `owns_creator(creator_id)`.

| Table | Read | Write |
|---|---|---|
| `profiles` | Owner reads own row; public sees only name + avatar via a `public_profiles` view | Owner updates own name/avatar/city; `is_admin` and `status` can never be changed by the user (column-level check) |
| `creator_profiles` | Anyone: `status='published'` and not deleted. Owner: all of own | Owner insert/update own (cannot set `suspended`); admin any |
| `portfolio_items`, `services`, `packages`, link tables | Anyone if parent creator published and item published. Owner: all own | Owner only |
| `categories`, `cities` | Anyone (active) | Admin only |
| `saved_creators`, `user_interests`, `saved_plans` | Owner only (creator sees a plan only when the customer shares it via WhatsApp, outside the app) | Owner only; `estimated_total_inr` set by server |
| `package_options` | Anyone if parent published | Creator owner only |
| `experiences`, `experience_photos` | Anyone if published and the creator is public; authors: their own in any state; admins: all | Author insert/update own (status and report count are not writable); photos: author insert/delete; deletes are soft for experiences |
| `reports` | Admins only (through `admin_list_reports`) | Only through `report_content`; closed only through the admin functions |
| `notifications` | Owner only | Written by the database; owner can only set `read_at` |
| `contact_events`, `analytics_events` | Creators see their own totals through `creator_stats`; admins read all | Contact events through `reveal_creator_contact`/`share_plan`; views only through `record_creator_view` (service role) |
| `admin_audit_logs` | Admin only | Written only inside the `admin_*` functions; no insert, update or delete through the API, and a trigger refuses updates and deletes for everyone |

Suspended users (`profiles.status='suspended'`) fail `is_active_user()` and cannot write anywhere.

## 6. RLS tests

`supabase/tests/*.sql` with pgTAP, run in CI against a local Supabase. Each policy is tested with at least four identities: anonymous, customer A, creator B, admin. Examples: A cannot edit B's portfolio; B cannot edit A's post that tags B; a non-admin cannot flip `is_admin`; suspended user cannot insert.

## 7. Seed data

`supabase/seed.sql`: categories (Photographers, Makeup artists, Mehndi artists, Hair stylists, Muralists, Wall artists, Nail artists, Wedding planners), launch cities, 12 demo creators with portfolio and services, 3 demo customers, 1 admin (local only). Demo images use free-licence stock or placeholders, never real people's work without permission.

## 8. Implementation notes (Milestone 2)

- `profiles` rows are created automatically by a trigger when someone signs up (name taken from Google or left empty).
- Users can only update `full_name`, `avatar_path`, `city_id`, `onboarded_at` on their own row (column privileges). A trigger blocks changes to `is_admin` and `status` from the API unless the caller is an admin.
- `creator_profiles`: owners can create one draft for themselves and edit it, never set `suspended`; deleting is not allowed through the API (soft delete comes with Studio settings).
- `reserved_slugs` blocks profile addresses like `admin`, `studio`, `hireforit`.
- `rate_limits` + `rate_limit_hit()` are internal; only the server's service role can use them.
- Launch cities and categories are inserted by a migration so production gets them too.

## 8b. Implementation notes (Milestone 3)

- **Publishing:** a creator profile can switch to `published` only when it has a photo, an intro of 20+ characters, a city, a phone or WhatsApp number, a starting price, at least one category, at least 3 portfolio photos and at least one published service. A trigger (`check_creator_publish`) enforces this and stamps `published_at`; `creator_publish_gaps(id)` returns what's missing for the Studio checklist. Removing photos or services later does not unpublish automatically.
- **Search vector:** `creator_profiles.search_vector` is kept up to date by triggers from name and category names (weight A), specialties and city (B) and bio (C), accent-insensitive (`unaccent`), `simple` dictionary so Indian names aren't stemmed.
- **Limits** (trigger `enforce_child_limit`, checked first in the app with friendlier messages): 60 portfolio photos, 20 services, 5 packages per service, 12 options per package, 5 categories per creator.
- **Moderation:** portfolio `status` `hidden`/`removed` can only be set by admins; creators can't edit or un-hide such items.
- **Column privileges:** owners may update only the editable `creator_profiles` columns; `search_vector` and `published_at` are written by triggers only.
- **Soft delete:** portfolio items and services set `deleted_at` (no delete privilege); packages and options are deleted outright when the creator removes them.
- **Planner options:** `package_options.kind` is `duration` (pick one; one is the default) or `addon` (pick any), with `price_delta_inr` ≥ 0. The estimate is calculated in the database (section 8c).
- **Demo data:** `supabase/seed.sql` (local only) has 12 published demo creators with placeholder images in `supabase/seed-media/`, generated by `scripts/generate-demo-data.py`.

## 8c. Implementation notes (Milestone 4)

- **Phone privacy:** `contact_phone` and `whatsapp_phone` are no longer selectable by `anon`/`authenticated` (column-level `select` grant on every other column). Generated columns `has_contact_phone` and `has_whatsapp` tell pages whether a button should show. The owner reads their numbers through `my_creator_contact()`. **Rule:** a new `creator_profiles` column that pages need must be added to that select grant.
- **Contact log:** `reveal_creator_contact(creator, channel)` and `share_plan(plan)` are the only ways to get a number; both require an active signed-in account, log a `contact_events` row (not for the creator's own profile) and add to `popularity`. Rows can't be inserted through the API.
- **Popularity:** `creator_profiles.popularity` = 3 per save + 1 per contact or plan share, maintained by triggers and the functions above; not user-writable. Used for "Popular" sorting and home rows.
- **Saved plans:** the browser sends only package, chosen options, date, city and notes. Trigger `saved_plans_prepare` checks the package is public, every option belongs to it, at most one duration (default added when none), the date isn't in the past (India time), then sets `creator_id`, `service_id`, `estimated_total_inr` and a `snapshot` (names and prices at planning time). Limit 100 plans per person; 500 saved creators.
- **Search:** `search_creators(q, match_all, category_slugs, city_slug, min_price, max_price, specialty, sort, page_size, page_offset)` returns card data and `total_count` for published creators only. Free text becomes a prefix query (`photographer` matches `Photographers`); the app retries with any-word matching when nothing matches every word. The search document now also includes published service names. Sorts: relevance, popular, price both ways, newest. Max 48 a page.
- **Home rows:** `popular_work()` (up to 2 photos per creator), `featured_services()` (one service with a cover per creator), `popular_specialties()` for the filter.
- These functions are `security definer` with explicit "published and not deleted" filters, so they never expose drafts or numbers.

## 8d. Quality pass (15 Dec 2026)

- **Image paths stay in the owner's folder:** check constraints on `creator_profiles.avatar_path`, `services.cover_path` and `portfolio_items.image_path`/`thumb_path` require `<kind>/<creator id>/<uuid>-<d|t>.<webp|jpg>` (security audit H1, `docs/reviews/2026-12-15-security-audit.md`).

## 8e. Implementation notes (Milestone 5)

- Explore reads go through three security definer functions, executable by `anon`, `authenticated` and `service_role`: `explore_feed(category_slug, before_created, before_id, page_size)` (newest first, keyset cursor on `created_at, id`, page size capped at 48), `explore_item(item_id)` (image, creator, first category, city and the published services linked through `service_portfolio_items`) and `explore_related(item_id, max_items)` (up to 6 from the same creator, then other creators in shared categories).
- They return only published images of published, non-deleted creators, and never phone numbers. Every row carries `kind` ('portfolio' for now) so experience images can join in Milestone 6. The feed uses the existing `portfolio_items_feed_idx`.
- Tests: `supabase/tests/explore.test.sql`.

## 8f. Implementation notes (Milestone 6)

- `experiences_prepare` (runs as the caller) makes the signed-in person the author, requires a public creator that isn't the author's own profile and a published service of that creator, and starts every experience published with no reports.
- `report_content(target_type, target_id, reason, details)` is the only way to write a report (security definer, signed-in and active only, public targets only, not your own content). One report per person per item. When 3 different people have open reports on an experience or its photos, it is hidden and the author is notified (D7).
- Notifications are written only by the database: `experience_tagged` to the creator's owner on a new experience, `experience_hidden` to the author. People can only mark their own as read (`read_at` is the only updatable column).
- Public pages read authors through `list_experiences`, `experience_detail` and `creator_experience_summary`, which show customers as first name plus last initial (`public_author_name`) and never expose `author_id` publicly; `experience_detail` also returns the author's own hidden experience to them with `is_mine`.
- `explore_feed`, `explore_item` and `explore_related` now read `explore_images`; experience photos have `kind = 'experience'`, the experience id and the author's short name.
- Tests: `supabase/tests/community_experiences.test.sql`.

## 8g. Implementation notes (Milestone 7)

- Views: the page calls the `recordView` server action from the browser once it is shown (so prefetches and crawlers don't count). The server skips the owner and bots, hashes the viewer with HMAC-SHA-256 (key: the service-role key; input: the India date plus the account id, or IP and browser for visitors) and calls `record_creator_view` with the service role. One row per viewer, creator, event and day; views of non-public creators are ignored.
- `creator_stats(days)` returns the signed-in creator's own totals for 1–90 days (views, call and WhatsApp taps, plan shares) plus all-time saves, experiences and average rating, and a daily series for the chart.
- Admin writes go only through `admin_set_experience_status`, `admin_set_portfolio_item_status`, `admin_remove_experience_photo` (returns the file paths so the server deletes the files), `admin_resolve_reports` ("keep"), `admin_set_creator_status`, `admin_set_account_status` and `admin_save_category`/`admin_save_city`. Each checks `is_admin()`, makes the change, closes the related reports, notifies the person affected and writes `admin_audit_logs` in one transaction. Admins can't suspend themselves or other admins. Suspending an account suspends its creator profile; restoring brings the profile back as a draft, so the creator publishes again.
- Admin reads: `admin_stats`, `admin_list_reports` (grouped by target, with title, thumbnail, link and current status), `admin_list_users` (search by name, email or creator name; wildcards escaped), `admin_list_experiences`.
- Deleting: `delete_my_creator_profile()` removes the caller's creator profile and everything under it, including customers' experiences about it (not allowed while suspended). Account deletion removes the auth user with the service role; the cascades remove the rest and reports by that person keep `reporter_id = null`. `my_media_files(with_account)` lists the files first so the server can delete them afterwards.
- Tests: `supabase/tests/studio_admin.test.sql`.

## 9. Admin provisioning

Admins are created only by running a documented SQL statement in the Supabase SQL editor (`update profiles set is_admin = true where id = '…'`). There is no in-app route that grants admin.
