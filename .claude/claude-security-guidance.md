# Security guidance for HireForIt

Read by the security-guidance plugin's reviews. Full detail: docs/SECURITY.md, docs/DATABASE.md.

- Every table has Row Level Security and explicit grants to `anon`, `authenticated` and `service_role` in its migration. A new table without RLS, or a broad `grant all` to `anon`/`authenticated`, is a finding.
- Every write is a server action: Zod parse, then `getActiveAccount()` or a guard from `lib/auth`, then a permission check, then the write. Never trust a user id, creator id, role or price sent from the browser.
- Phone numbers: pages and queries must never select `creator_profiles.contact_phone` or `whatsapp_phone`. Numbers come only from `reveal_creator_contact`, `share_plan` or `my_creator_contact`.
- Plan prices are computed by the database trigger `saved_plans_prepare`; code must not write `estimated_total_inr`.
- `security definer` functions must set `search_path = ''`, filter to published and not-deleted rows when public, and revoke execute from `public` before granting it.
- The service-role client is used only through `lib/supabase/admin.ts`, on the server.
- Redirects after sign-in go through `safeNextPath`; never redirect to a URL taken straight from the request.
- Uploaded images are checked by their bytes (`lib/media/image-info.ts`) and stored under random keys; media keys must match `isMediaKey`.
- Don't log email addresses, phone numbers, tokens or codes.
