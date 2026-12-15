# Product

<!-- impeccable:product-schema 1 -->

Written 15 Dec 2026 from the founder-approved docs (docs/PRD.md, docs/ROADMAP.md, docs/DESIGN_SYSTEM.md). Lines marked _(inferred)_ were not confirmed by the founder in this form.

## Platform

web

## Users

- **Customers** in Indian cities (launch list in `supabase/migrations/20261205100100_reference_data.sql`) looking for an independent creator for an event or occasion: weddings, pre-wedding shoots, mehndi, bridal makeup, murals, decor. Mostly on phones, often on mobile data _(inferred)_. They browse without an account and sign in only to save, contact or plan.
- **Creators**: independent photographers, makeup artists, mehndi artists, hair and nail artists, muralists, wall artists, planners and decorators. They build a profile, portfolio, services and packages in Studio, and get contacted by phone or WhatsApp.
- **Admin**: the founder's team moderating content (Milestone 7).

## Product Purpose

Discovery and connection only. Customers see real work and starting prices, plan a package estimate, and contact the creator directly by phone or WhatsApp. HireForIt never takes payment, never confirms bookings, and has no calendars or chat. Success: customers find a suitable creator quickly and reach them; creators get enquiries from a profile they control.

## Positioning

Image-first local discovery with honest prices ("Starting from ₹X") and a package planner that turns a creator's own options into a shareable WhatsApp plan, without the platform standing between customer and creator.

## Operating Context

- Contact happens on WhatsApp or a phone call, outside the app. The plan text is written to be pasted into WhatsApp.
- Prices are in rupees with Indian digit grouping.
- Zero-spend hosting (Cloudflare Workers free tier, Supabase Free, R2), so pages must stay light.

## Capabilities and Constraints

- Sign-in: email (6-digit code or link) and Google only. No phone OTP, no passwords.
- Customers: browse, search with filters, save creators, plan packages (My plans), call/WhatsApp behind sign-in, post experiences (Milestone 6).
- Creators: Studio for profile, portfolio, services, packages and planner options; publish when complete.
- Out of scope: payments, bookings, calendars, availability, chat, subscriptions, ads, AI recommendations.
- Copy rules: prices are "Starting from ₹X" / "From ₹X"; "No payment is collected on HireForIt. Contact does not confirm a booking."; experiences are never called "verified"; "Elite"-style labels only when backed by real data.

## Brand Commitments

- Name: HireForIt (wordmark "Hireforit." with a yellow full stop). Tagline used on home: "Find trusted creators near you — just Hireforit."
- Founder's Figma reference: `docs/design-reference/figma-reference.pdf`. Visual system recorded in DESIGN.md and docs/DESIGN_SYSTEM.md (approved 5 Dec 2026).
- Font decided by the founder: Plus Jakarta Sans.

## Evidence on Hand

- No real creators, testimonials or ratings yet. Local demo data (`supabase/seed.sql`) uses placeholder images; never present it as real.
- Category illustrations from the Figma have not been supplied; Lucide icons on soft purple tiles stand in.

## Product Principles

1. Work first: the creator's images carry the page; chrome stays quiet.
2. Honest by default: starting prices, estimates labelled as estimates, no implied bookings or verification.
3. Browsing is free: no sign-in wall until someone saves, contacts or plans.
4. Phone-first: every screen works one-handed on a small phone before it is widened for desktop.
5. Creators own their contact: numbers are revealed one at a time to signed-in people, never scraped.

## Accessibility & Inclusion

WCAG 2.1 AA target: visible focus, 44px touch targets, text contrast (yellow always carries black text), alt text on portfolio images, no sideways scrolling on phones.
