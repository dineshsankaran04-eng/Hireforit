# HireForIt Design System

Status: Milestone 0, approved direction (5 Dec 2026). Founder delegated remaining design-system choices to engineering.
Source: `docs/design-reference/figma-reference.pdf` (Figma export, 5 Dec 2026). Tokens live in `app/globals.css` (CSS variables mapped into Tailwind). Live preview of every component: run the app and open `/design-system`.

## 1. What the reference contains

| Group | Screens | Notes |
|---|---|---|
| Brand / splash | Splash ("Hireforit / Welcome"), 3 intro slides | Purple full-bleed, illustration cards, yellow wordmark accent |
| Auth & onboarding | Phone entry, OTP entry, full name, interest picker | **Phone OTP is replaced by email + Google in V1** (founder decision, 5 Dec 2026). Layout and copy carry over. |
| Discovery | Home (categories, "Top creators near you", "Choose by past work"), Search results (filters, price range, sort), Explore (2-column masonry), Creator profile, Work detail | These define the core visual language |
| Package planning | Package configurator (duration, deliverables, add-ons, event preferences, estimated price), Plan summary ("Share plan on WhatsApp", "Call creator", "Copy plan") | **In V1** (decision D4). |

Not covered by the designs (to be designed in code from this system): customer account, saved list, experience submission form, creator Studio (dashboard), admin, error/empty states, desktop layouts.

## 2. Visual language

- **Personality:** bold, warm, image-first. Big photos with rounded corners, short bold headings, very little chrome.
- **Colour roles:** purple `#8731FF` is the brand and primary interactive colour (primary buttons, active tab, links like "See all", "View profile", ratings). Yellow `#FFEE00` is reserved for the single most important action on a screen, usually on a black pill bar ("Contact", "Plan similar", "Share plan on WhatsApp"). Amber `#FFB800` marks selection and focus in onboarding (focused input border, selected interest chip) and star ratings. Everything else is white, warm light grey `#F5F5F3` and black.
- **Black action bar:** a floating black pill at the bottom of detail screens holding secondary text actions plus a yellow primary. On desktop this becomes a sticky side panel (see section 5).
- **Typography:** heavy geometric sans for headings, regular weight for body, small grey meta lines (e.g. "Wedding · Portrait · Events"). Fonts were flattened in the export, so the family can't be read. **Font: Plus Jakarta Sans** (free, Google Fonts), decided 5 Dec 2026.
- **Iconography:** simple outline icons (home, compass, heart, person) with purple active state. Lucide matches this style. Category tiles use colourful purple/yellow illustrations, which need to be supplied as image assets.
- **Prices:** always "From ₹2,500" in cards and "Starting from ₹X" on profiles and services (brief requirement). Indian digit grouping via `Intl.NumberFormat('en-IN')`.

## 3. Tokens

See `app/globals.css` for values. Summary:

| Token group | Values |
|---|---|
| Brand | brand-500 `#8731FF` (sampled), 600/700 darker proposals, 200 `#D0BCFF`, 50 `#F7F2FA` |
| Accent | accent-400 `#FFEE00` (CTA yellow), accent-500 `#FFB800` (amber selection/stars) |
| Neutrals | ink-900 `#000`, ink-800 `#1D1B20`, ink-500 `#575757`, ink-400 `#737371` (placeholders, AA on white), ink-300 `#A3A3A1` (icons only, not text), line `#E8E8E6`, surface-muted `#F5F5F3`, surface `#FFF` |
| Feedback | success, warning, danger (proposals, used sparingly) |
| Type scale | 12 / 14 / 16 / 18 / 22 / 28 / 36 / 48 px |
| Spacing | 4px base: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64 |
| Radius | 8 (small), 12 (inputs), 16 (cards/images), 24 (sheets), full (pills) |
| Shadows | three subtle levels; the design is mostly flat |
| Breakpoints | sm 640, md 768, lg 1024, xl 1280 |

**Contrast checks to respect:** white text on `#8731FF` passes AA for large and bold text (about 4.9:1). Yellow `#FFEE00` must always carry black text, never white. Amber focus borders must be paired with a visible focus ring for keyboard users.

## 4. Components

Built once in `components/ui` on Radix UI primitives in the shadcn/ui style (copied-in source, restyled with these tokens), then reused everywhere. Implemented in Milestone 1: Button, Input, Textarea, Field, Label, Chip, Card, Badge, Dialog/Sheet, Dropdown menu, Tabs, Skeleton, Toast, Image frame, Price, Empty and Error states. Navigation: SiteHeader, BottomNav, SideNav.

| Component | Variants / notes |
|---|---|
| Button | `primary` (purple, white text), `cta` (yellow, black text), `secondary` (white, grey border, pill), `ghost`, `link` (purple text); sizes sm/md/lg; loading state; min height 44px |
| Action bar | Black pill with text actions plus one `cta`; mobile only, fixed to bottom |
| Input / Textarea / Select | Light border, 12px radius, amber or purple focus border plus focus ring, label above, helper and error text below |
| Chip | Filter chips (grey pill), selectable interest chips (purple → amber when selected), category tags |
| Card | Creator card (image, name, meta, price, rating, save heart), Service/package card, Experience card |
| Image container | Fixed-ratio for cards; natural-ratio for masonry; rounded 16px; blur placeholder; lazy-loaded; never stretched |
| Masonry grid | 2 cols mobile, 3 tablet, 4–5 desktop; minimal text under images |
| Navigation | Bottom tab bar (Home, Explore, Saved, Profile) on mobile/tablet; top nav with search on desktop; side nav in Studio and Admin |
| Tabs | Pill tabs (e.g. "Past work / About studio") |
| Dialog / Sheet | Dialog on desktop, bottom sheet on mobile (login prompt, report, filters) |
| Dropdown / Menu | For sort, account menu, row actions |
| Badge | Content type ("Portfolio", "Customer experience"), status (Draft, Published, Hidden), "Elite" style labels only if backed by real data |
| Rating | Star + number + "Read reviews" link; ratings are optional and never labelled "verified" |
| Toast | Success, error, info |
| Empty / Loading / Error states | Illustration + one line + one action; skeletons that match card shapes; friendly error with retry |

## 5. From mobile reference to responsive web

| Screen | Mobile (matches reference) | Desktop (new) |
|---|---|---|
| Home | Single column, horizontal category tiles, 2-up creator cards | Hero search, category row, 4-up creator grids, max width 1280px |
| Search | Filter chips row, stacked result cards | Left filter panel + 3-column results |
| Explore | 2-column masonry | 4–5 column masonry, detail opens in a modal with its own URL |
| Creator profile | Portrait hero, tabs, black action bar | Two columns: gallery and tabs left, sticky contact and price card right |
| Work detail | Full-width image, creator row, "Plan similar" bar | Image left, details and related work right |
| Onboarding | Purple header with white card | Centred card on purple split screen |
| Studio / Admin | Stacked sections, top tab menu | Side navigation + content area |

Rules: never stretch a mobile column across a desktop screen; keep reading widths under 720px; bottom nav is hidden from `lg` and up.

## 6. Package planner components (V1)

| Component | Notes |
|---|---|
| Option segmented control | Duration choices as pills ("2 hours / 4 hours / Full day"); selected = yellow fill, black text; helper line below ("4 hours adds ₹1,500") |
| Add-on row | Checkbox row in a grey rounded tile: label left, "Included" or "+ ₹1,500" right; purple checkbox |
| Event preferences | Date picker, city select (fixed list), special requirements textarea |
| Estimate block | "Estimated price" label, large ₹ total, breakdown line ("Base + duration + add-ons"), note "Creator confirms final price" |
| Info note | Pale yellow box: "Make it official with your creator. Confirm availability, final price and terms directly before agreeing to the service." |
| Plan summary | Key/value list (date, duration, location, deliverables, requirements), "Edit plan" link, actions: Call creator, Copy plan, primary yellow "Share plan on WhatsApp" in black pill; footer "Contact does not confirm a booking." |
| Stepper bar | Black pill "Step 1 of 2 · Review plan" on mobile; on desktop the estimate and actions sit in a sticky right column |

## 7. Decisions taken by engineering (delegated)

- Plus Jakarta Sans for all text, weights 400/500/600/700.
- Category tiles use the Figma illustrations if exported (please send SVG/PNG when convenient); until then, Lucide icons on a soft purple tile.
- Badges like "Elite" only appear when backed by an admin-set flag; ratings are shown as "4.8 · 12 experiences" and never as "verified".
- Dark mode is not in V1; tokens are structured so it can be added later.
