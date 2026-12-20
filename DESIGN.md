---
name: HireForIt
description: Bold, warm, image-first discovery of local creators
colors:
  brand-purple: "#8731ff"
  brand-purple-deep: "#6f1ff0"
  brand-purple-darkest: "#5a14c9"
  brand-lilac: "#d0bcff"
  brand-lilac-pale: "#ece3fb"
  brand-mist: "#f7f2fa"
  cta-yellow: "#ffee00"
  cta-yellow-pale: "#fffbd6"
  select-amber: "#ffb800"
  ink-black: "#000000"
  ink-charcoal: "#1d1b20"
  ink-grey: "#575757"
  ink-placeholder: "#737371"
  ink-faint: "#a3a3a1"
  line: "#e8e8e6"
  surface-warm: "#f5f5f3"
  surface: "#ffffff"
  success: "#0e6e4f"
  warning: "#9a5100"
  danger: "#b42318"
typography:
  display:
    fontFamily: "Plus Jakarta Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 700
    lineHeight: 1.1
  headline:
    fontFamily: "Plus Jakarta Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.2
  title:
    fontFamily: "Plus Jakarta Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
  body:
    fontFamily: "Plus Jakarta Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Plus Jakarta Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
rounded:
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.brand-purple}"
    textColor: "{colors.surface}"
    rounded: "{rounded.full}"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.brand-purple-deep}"
  button-cta:
    backgroundColor: "{colors.cta-yellow}"
    textColor: "{colors.ink-black}"
    rounded: "{rounded.full}"
    height: "44px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-black}"
    rounded: "{rounded.full}"
    height: "44px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-black}"
    rounded: "{rounded.md}"
    height: "48px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
  chip-filter:
    backgroundColor: "{colors.surface-warm}"
    textColor: "{colors.ink-charcoal}"
    rounded: "{rounded.full}"
    height: "40px"
---

# HireForIt design

Source of truth for values: `app/globals.css`. Longer rationale: `docs/DESIGN_SYSTEM.md` (approved 5 Dec 2026). This file is the incumbent system recorded for design tools; refine it, don't replace it.

## Overview

Bold, warm, image-first. Creators' photos are the content; the interface is white, warm grey and black around them, with purple as the brand voice and yellow saved for the one action that matters most on a screen. Mostly an **Operate** surface (find, compare, contact), with a **Persuade** hero on the home page. Anti-references: generic marketplace templates, gradient-heavy "AI" landing pages, booking-site clutter.

## Colors

- **Brand purple** is primary interaction: primary buttons, active navigation, links ("See all"), selection borders in the planner, the home hero band.
- **CTA yellow** marks the single most important action (WhatsApp, Share plan on WhatsApp, Search in the hero). It always carries black text, never white.
- **Amber** marks selection in onboarding chips and star ratings.
- Neutrals: black and charcoal text, grey meta lines, warm light grey for muted surfaces and filter chips, hairline `line` borders.
- Feedback colours (success, warning, danger) are used sparingly, in badges and form errors.

## Typography

Plus Jakarta Sans everywhere. Headings heavy (700), short and direct; body regular; small grey meta lines for category, city and similar ("Photographers · Chennai"). Prices are semibold.

## Layout

Phone-first. Single column on phones, 2/3/4-up grids from sm/lg/xl, content max width about 1280px, reading text under 720px. Bottom tab bar (Home, Explore, Saved, Profile) below `lg`, top navigation with search from `lg`. Masonry (2 to 4 columns) for portfolio and popular work, with stored image sizes so nothing jumps. Pages never scroll sideways on phones.

## Elevation & Depth

Mostly flat with tonal layering: white cards with a hairline border on white or warm-grey backgrounds. Hover lifts creator cards with a soft shadow. No glows, no glassmorphism.

## Shapes

Rounded but not bubbly: 16px for cards and images, 12px for inputs, pills for buttons, chips and badges.

## Motion

Quiet and quick; motion explains a change or answers a tap, never decorates. Tokens in `app/globals.css`: `--ease-out` (cubic-bezier(0.23, 1, 0.32, 1)) for anything responding to the user, `--ease-sheet` for bottom sheets, press 120ms, routine 200ms, sheets 320ms.

- Every tappable surface squeezes slightly on press (buttons 0.97, chips 0.96, cards and photos via `.pressable`).
- Bottom sheets slide up from the edge; desktop dialogs scale in from 0.96. Exits are faster than entrances.
- Photos ease in over their grey frame when they arrive (`FadeImage`); cached photos show at once.
- Saving a creator pops the heart once. A changed estimate pops the number once.
- `prefers-reduced-motion` removes movement and keeps the state changes.

## Phone patterns

- The header slides away while scrolling down and returns on any scroll up (phones and tablets only).
- The current bottom tab sits on a lilac pill.
- Home rows (categories, creators, services) are sideways snapping rails on phones, with the next item peeking in; grids from sm.
- Search, category and saved results are compact rows on phones (photo left), cards from sm. Active filters show as removable black chips.
- A creator profile keeps WhatsApp and Call in a bar above the tab bar once the profile's own buttons scroll away.
- Portfolio photos open in a full-screen viewer you can swipe through.
- The package planner shows a floating running estimate while the estimate block is off screen.
- Results and profiles show skeletons shaped like the page while loading.

## Components

All in `components/ui` (Button with primary, cta, secondary, ghost, link; Input, Textarea, Select, Field, Label; Chip; Card; Badge; Dialog; Dropdown; Tabs; Skeleton; Toast; ImageFrame; Price; Empty and Error states). Feature components: creator card, search filters (plain GET form), package planner (package radio cards, duration pills, add-on pills, estimate block), contact buttons, save button.

## Do's and Don'ts

- Do let images lead; keep chrome quiet and text short.
- Do use one yellow CTA per screen at most.
- Do write prices as "Starting from ₹X" or "From ₹X", estimates as estimates.
- Do keep 44px touch targets and visible focus rings.
- Don't put white text on yellow, or gradient text anywhere.
- Don't hardcode colours: use the tokens.
- Don't label anything "verified"; don't imply a booking.
