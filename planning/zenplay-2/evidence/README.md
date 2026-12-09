# Screenshot evidence and verification

Captured 9 December 2026 using real headless Microsoft Edge **158.0.4370.61** and disposable temporary profiles. Screenshots are raw browser renders, apart from labelled contact sheets assembled for comparison. No existing user browser profile, save or account was used.

## Local application

Fresh `npm run build` succeeded; Node 26.14.0. All eight games and Home captured at 320 × 700, 360 × 800, 390 × 844, 768 × 1024 and 1440 × 1000 CSS pixels. `audit.json` contains 80 captures with geometry/text/resources, input observations and initial sandbox public-site failures. Default theme is the application's current dark preference. Capture order means saves/cache warm across pages; this is not a controlled cold-load performance benchmark.

`deeper-interactions.json` confirms a legal Fifteen move, actual Word Search word, Mahjong pair removal/Undo and a full Flags round. The first Fifteen smoke tap was non-adjacent and unchanged; it must not be presented as a successful slide.

## Public production

`production.json` and `live-*.png` are the successful independent read-only pass outside the network sandbox: all eight games and Home, plus discovery responses. The earlier `production-*.png` files show restricted-network error pages and are deliberately labelled failures in the gallery. They are not screenshots of the actual public app and do not prove an outage. No dashboard credentials/settings or hosted records were changed. A guessed `/manifests/solitaire.webmanifest` returned 404; the actual linked manifest is `/games/solitaire/manifest.webmanifest`, so that guessed URL is not an installation defect.

## Technical baseline

- Production build: passed; 325 precache entries, 6944.22 KiB; existing Browserslist-age and Node registration warnings.
- Existing `npm run test:seo-browser`: passed all thirteen shells, eight games, saves/history/Continue, Help/preferences, emulated drag, offline routes and explicit worker updates. Zero runtime/console warnings in its accepted run.
- ZP01 local capture: zero runtime/console warnings. Public read-only pass: zero runtime exceptions.
- Unit suite/lint were not rerun for the existing application: production code is unchanged. Build includes project typechecking. Planning tools and links receive their own review checks.
- Direction screenshots/geometry: `directions/verification.json`; all three directions, seven required views, phone Solitaire at 320/360/390 and desktop at 1440. Additional full-page images preserve content below the fold.
- Final direction pass: 42 viewport captures, zero geometry/image issues and zero runtime exceptions. The contact sheet compares all 21 direction/screen combinations.
- Review check: `review-verification.json`; 171 static local references returned successfully, no broken images/runtime exceptions, desktop and 320px overview reflow, gallery filtering and all three settings toggles verified. Final phone number-pad targets measured 62–66px wide at 390px. These measurements do not certify the small board cells.

## Limits

CSS/touch emulation is not physical-device, screen-reader, native zoom or installed-PWA certification. No full Solitaire/Sudoku/Pairs/Mahjong/Word Search/Fifteen win was manually played to completion. Source and existing acceptance provide supporting correctness evidence, not a substitute for later real completion review. No longitudinal retention, field Core Web Vitals or user study was performed. Hosted account lifecycle remains previously reported; no live account or payment was exercised.

The screenshots document a baseline and alternatives. They are not promises that every item pictured is implemented or approved.
