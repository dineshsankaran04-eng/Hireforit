# HireForIt V1 — Product Requirements

Status: Milestone 0 draft, awaiting founder approval. Source: founder's master build brief (V1.0) and Figma reference.

## 1. Summary

HireForIt is a responsive web app where customers discover independent creators (photographers, makeup artists, mehndi artists, muralists and similar), look at their work and starting prices, and contact them by phone or WhatsApp. Customers can share experiences with photos after using a creator. HireForIt does discovery and connection only: no payments, bookings, calendars, commissions or chat.

## 2. Decisions recorded

| # | Decision | Date |
|---|---|---|
| D1 | Login is **email (magic link / password) and Google** for V1. Phone OTP is out of V1 and listed in `FUTURE_ROADMAP.md`. | 5 Dec 2026 |
| D2 | Work is kept in the local project; the GitHub repo `dineshsankaran04-eng/Hireforit` only receives changes after the founder approves each one. | 5 Dec 2026 |
| D3 | All 18 non-negotiable product decisions in the brief (section 3) stand. | Brief |
| D4 | **Package planner is in V1** (from the Figma designs): customers build an estimate from a creator's package and share it on WhatsApp. No payment, no booking. | 5 Dec 2026 |
| D5 | Font: Plus Jakarta Sans; remaining design-system choices delegated to engineering. | 5 Dec 2026 |
| D6 | Locations are a fixed, admin-editable list of cities. | 5 Dec 2026 |
| D7 | Experiences publish immediately; auto-hidden after 3 distinct reports until an admin reviews. | 5 Dec 2026 |
| D8 | **Zero-spend hosting:** Supabase Free (database + auth), Cloudflare R2 free tier for images, Cloudflare Workers free tier, free nightly backups via GitHub Actions. No domain yet (uses the free `*.workers.dev` address). | 5 Dec 2026 |

## 3. Users and roles

One account per person. A person is always a **customer** and can additionally become a **creator** by completing creator onboarding. **Admin** is a separate flag granted only by a secure manual process (SQL run by the founder), never by the app.

| Capability | Visitor | Customer | Creator | Admin |
|---|:-:|:-:|:-:|:-:|
| Browse home, explore, search, profiles, services | ✓ | ✓ | ✓ | ✓ |
| Save creators | | ✓ | ✓ | ✓ |
| Call / WhatsApp a creator | | ✓ | ✓ | ✓ |
| Submit, edit, delete own experiences | | ✓ | ✓ | ✓ |
| Report content | | ✓ | ✓ | ✓ |
| Manage own creator profile, portfolio, services | | | ✓ | |
| See experiences that tag them, own analytics | | | ✓ | |
| Moderate content, suspend accounts, manage categories, view audit log | | | | ✓ |

## 4. Modules (V1 scope)

1. **Authentication:** Google sign-in, and email sign-in with a 6-digit code (the same email also has a one-tap link), through Supabase Auth. No passwords. Phone OTP can be added later as another method. Protected actions open a login dialog and return the user to the action afterwards. Rate limiting, secure logout, session refresh.
2. **Customer onboarding:** welcome slides, sign in, full name, interests, location. Short and skippable; browsing never requires it.
3. **Creator onboarding:** name, unique slug, photo, intro, location, contact phone, WhatsApp, categories, specialties, starting price, portfolio images, services. Saves as draft; publishes when required fields are complete. No manual approval.
4. **Home:** search, categories, recommended (by interests), near you (by chosen city), popular creators, popular work, featured services.
5. **Explore:** Pinterest-style masonry of creator portfolio images and customer experience images, cursor pagination, detail view with attribution, content-type label, related images.
6. **Search:** by name, category, service, location; filters for category, location, price, specialty; server-side with pagination using PostgreSQL full-text search.
7. **Creator profile:** public URL `/creator/{slug}`, SEO metadata, portfolio, services, experiences, Call and WhatsApp buttons.
8. **Services and packages:** name, description, cover, starting price, packages with inclusions, optional duration, linked portfolio images. Shown as "Starting from ₹X".
9. **Package planner (D4):** on a service package, the customer picks a duration option and add-ons (e.g. "Highlight reel +₹1,500"), enters event date, city and special requirements, and sees "Estimated price ₹X — creator confirms final price". They can **Share plan on WhatsApp** (pre-filled message to the creator), **Call creator** or **Copy plan**. Plans are saved to the customer's account ("My plans"). The price is recalculated on the server. Clear copy: "No payment is collected on HireForIt. Contact does not confirm a booking." Creators define options and add-on prices in Studio.
10. **Contact:** `tel:` and `wa.me` links behind login; each click is logged server-side as a contact intent, never as a booking.
11. **Customer experiences:** title, description, tagged creator, service, images, optional rating, location, consent checkbox. States: draft, pending review, published, hidden, removed. Published immediately; auto-hidden after 3 reports (D7). Tagged creator is notified. Never labelled "verified".
12. **Creator Studio:** overview metrics (profile views, portfolio views, call clicks, WhatsApp clicks, experience count), profile, portfolio (add, edit, reorder, delete), services, experiences, notifications, settings.
13. **Admin:** users, creators, categories, reports queue, content moderation, suspensions, audit log, platform statistics.
14. **Notifications:** in-app only: tagged in an experience, moderation outcome, account notices.

## 5. Key user journeys (also the end-to-end test list)

1. Visitor lands on Home, searches "wedding photographer Chennai", opens a creator profile. No login.
2. Visitor taps WhatsApp → login dialog → signs in with Google → completes name → returns to the profile and WhatsApp opens.
3. Customer saves a creator and finds them in Saved.
3b. Customer opens a package, picks options, sees the estimate, taps "Share plan on WhatsApp"; the plan appears in My plans.
4. Person registers, chooses "I'm a creator", fills onboarding, uploads portfolio, adds a service, publishes; profile appears in search.
5. Customer submits an experience tagging that creator; creator sees a notification.
6. Someone reports the experience; admin hides it; the action appears in the audit log.
7. A logged-in non-creator opens `/studio` and is refused; a creator cannot edit another creator's data.

## 6. Out of scope for V1

Payments, commissions, booking, calendars, availability, refunds, cancellations, in-app chat, subscriptions, AI recommendations, social graph, reels/stories, ads, brand bidding, and **phone OTP**. Ideas go to `FUTURE_ROADMAP.md`.

## 7. Open questions

- None blocking. Domain to be chosen before public launch (Milestone 8).
