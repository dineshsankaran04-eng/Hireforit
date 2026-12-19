# Design pass: mobile first (19 Dec 2026)

This pass refines the V1 public pages for phones. It used the founder's design skill (Design Master), Impeccable (polish, animate, adapt) and the web quality skills. The existing look in DESIGN.md is kept, and desktop layouts are unchanged.

## What changed

| Area                              | Before                                    | After                                                                                                          | Why                                           |
| --------------------------------- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Taps                              | No press feedback; a grey flash on tap    | Buttons, chips, cards and photos shrink slightly when pressed. The tap flash and the double-tap delay are gone | Phones need instant acknowledgement           |
| Header                            | Always on screen                          | Slides away while scrolling down and comes back on scroll up (below lg)                                        | More room for photos                          |
| Bottom tabs                       | Coloured icon only                        | The current tab sits on a lilac pill that grows in                                                             | Clearer location, in the Material style       |
| Sheets and dialogs                | Appeared instantly                        | The sheet slides up and has a grab handle; the desktop dialog scales in                                        | Spatial continuity                            |
| Photos                            | Painted line by line on slow data         | Ease in over the grey frame (except the first images on screen)                                                | Calmer loading                                |
| Home categories                   | A two-column list of tall tiles           | A two-row sideways rail of icon tiles                                                                          | Much shorter section                          |
| Home creator rows                 | Full-width cards stacked down the page    | A sideways rail that snaps to each card, with the next card peeking in                                         | Faster browsing and a shorter page            |
| Results (search, category, saved) | Full-width cards, about 370px each        | Compact rows with the photo on the left, about 120px each                                                      | About 3 times as many results per screen      |
| Filters                           | The panel opened whenever a filter was on | Each active filter shows as a black chip you can tap to remove; the panel stays closed                         | Filters are visible without opening the panel |
| Creator profile                   | WhatsApp and Call scroll away             | A contact bar appears above the tabs once the header buttons scroll off                                        | Contact stays within thumb reach              |
| Portfolio                         | Tapping opened the raw image in a new tab | A full-screen viewer with swipe, arrow keys, a counter, dots and the caption                                   | Visitors stay on the profile                  |
| Save                              | Static heart                              | The heart pops once when you save                                                                              | A small reward for a rare action              |
| Package planner                   | The estimate was only at the bottom       | A floating running estimate shows while you pick options, and the number pops when it changes                  | You see the effect of each choice             |
| Search loading                    | Blank until the server answered           | A skeleton shaped like the results                                                                             | Feels faster on mobile data                   |

Loading skeletons were also tried on the creator and category pages, then removed: with streaming, unknown profiles returned 200 instead of 404.

## Checks

- Impeccable detector:
  - At 390x844 (home, search, creator and service pages): no findings.
  - At 1440x900: one note that the featured-services rail touches its container edge. The rail sat the same way before this pass.
- Lighthouse (mobile, local build), scores in the order performance, accessibility, best practices, SEO:

  | Page    | Scores                                          |
  | ------- | ----------------------------------------------- |
  | Home    | 92, 100, 100, 100                               |
  | Creator | 87, 100, 100, 100                               |
  | Service | 91, 100, 100, 100                               |
  | Search  | 82, 100, 100, 66 (search is noindex on purpose) |

  Layout shift (CLS) is 0 on every page.

- `npm run check` passed: lint, types and 76 unit tests. Playwright: 61 passed, 3 skipped.
- Reduced motion: all movement is cut to 1ms, and state changes stay visible.
- No server, database or permission code changed. The diff adds client UI only.
