# Weekly journeys expanded — 15 December 2026

The owner requested more weekly journey content after accepting the homepage.
Three optional routes now sit alongside the original weekly journey, giving four
routes with four stops each. There are no deadlines or required completion order.

## New routes

| Route | Word Search | Pairs | Sudoku | Fifteen | Keepsake |
| --- | --- | --- | --- | --- | --- |
| Through the orchard | Orchard | 8 pairs | Easy | Gentle · 20 steps | An apple from the orchard |
| By the river | Riverside | 8 pairs | Medium | Steady · 40 steps | The little river boat |
| Under the stars | Starlight | 12 pairs | Medium | Steady · 40 steps | A lantern under the stars |

The route chooser shows original artwork, puzzle level, each route's own progress,
saved attempts and a selected check. Every route has four open stops. Its dated
keepsake appears in Collections after all four are genuinely completed and can be
downloaded as a private, self-contained SVG. The Journal includes each completed
route separately. The homepage resumes an available saved route.

Six new bundled Word Search boards supply two variants for each new theme. They
are route content; the normal Word Search chooser and original twelve boards keep
their existing rotation. All four routes have different Sudoku IDs each week,
using the existing two Easy and two Medium boards. Matching and sliding layouts
use distinct route seeds. Bundled boards rotate: this is not a promise of newly
authored unique Sudoku/Word Search grids every week.

## Compatibility

The original `journeyDefinitions(week, '1')`, scene rotation, challenge IDs,
initial puzzle states and ordinary/Daily save stores are unchanged. The original
twelve-week regression fingerprint still passes. A real newly exported original
keepsake is byte-for-byte identical to the historical 14 December SVG.

New routes use separate generator identities and a `trail` URL parameter; the
existing week/stop URLs remain valid and default to the original route. No new
database store, schema, preference, account requirement or entitlement is added.
Progress and saves are isolated by existing challenge IDs. Mixed-route finishes
cannot award a keepsake. New route identities/states and the six word grids have
their own pinned regression fingerprints. Unknown saved versions remain intact.

Back links, replay, past-week navigation, Collections and downloads retain their
route. Switching routes focuses the new heading. The original route's dated
Journal entry identity is retained; new entries add a route suffix.

## Validation and review

[Evidence](evidence/weekly-journeys-expanded-20261215/) is isolated from the earlier
journey milestone. It includes four new Riverside captures: desktop/phone route
selection, earned phone keepsake and its Collections shelf. Desktop and earned
phone views were inspected. No extra original-route screenshots were taken.

- All 28 focused journey, Daily and Word Search tests pass. New groups cover
  distinct reproducible routes over twelve weeks, four different Sudoku IDs,
  valid new word grids, progress isolation/deduplication, private export gating,
  durable Journal records, client continuity validation, exact save restoration,
  preservation of future formats and deep links.
- Production build/TypeScript, focused lint and all 56 production HTML/SEO
  documents pass. The final route-selection focus change is included in the build.
- The existing journey browser suite passes twice: original route and Riverside.
  Each completes all four actual engines, saves/resumes/replays, downloads and
  compares the real SVG, verifies Collections, archive/week rollover, offline
  reopening, preservation of ordinary/Daily saves and controlled recovery.
  Responsive checks cover 320/360/390/430/768/1440 and enlarged text/display modes.
- The expanded run also visits all route selectors and opens the real 24-card
  Starlight board. Riverside verifies Medium Sudoku and the 40-step sliding puzzle;
  completing it leaves the original route incomplete.
- A final native-input check verifies route-switch heading focus, Starlight's
  saved Word Search/back link and the homepage's actual Continue journey link.
- All eight permanent Solitaire design groups pass, with captures disabled.

No runtime exceptions. The separate earlier Vite SSR unit-loader limitation is
not requalified; production SSR and HTML checks pass separately. Unrelated full
suites and hosted cross-device continuation for the new identities were not
repeated. Older hosted clients/readers may require a matching qualified release;
existing owner, physical-device and release gates remain separate.

Local preview: `http://127.0.0.1:5188/journeys/`, built into
`node_modules/.tmp/weekly-journeys-expanded-dist`. The approved homepage and retained
comparison remain available. No commit, push, publication, provider operation,
hosted migration, payment or analytics change.
