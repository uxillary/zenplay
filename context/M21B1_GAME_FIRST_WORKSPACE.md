# M21B.1 — Game-first workspace

Date: 2026-12-03 (Europe/London). Branch: `codex/m20b1-seo-vertical-slice`.
Status: implemented locally; owner visual acceptance required before M21B.2.

## Delivered experience

All eight games use the same compact workspace: Games/library link, one game H1, Help & rules and display/accessibility preferences. The phone header labels Help briefly; its accessible name remains “Help and rules”. Library and display controls have consistent SVG icons and at least 44px-high targets at normal scale.

Game pages no longer sit inside a bordered, padded outer card. The workspace uses the existing cream/green, dark and high-contrast tokens, with restrained separators and responsive gutters. The homepage retains its existing layout. Solitaire keeps its felt, card artwork, four-action toolbar, appearance/options menu, handedness and scrolling pile regions. Its default mobile gameplay surface now follows the roughly 52px header directly, rather than the former introduction. Other boards retain their individual geometry and artwork.

Removed the permanent introductions, rules article and related-game tail from active play. Also removed the duplicated Sudoku instruction paragraph and Fifteen instruction footer. Useful in-game feedback, puzzle targets, Flags setup/learning feedback and save warnings remain.

## Shared component architecture

- `AppFrame` accepts a workspace variant shared by prerender and runtime. Home/utilities retain their existing panel treatment.
- `GameShell` owns the navigation, native `details`/`summary` Help disclosure and accessibility entry point. Its children remain mounted when Help changes. The native `open` attribute controls visibility; CSS preserves that behavior while the disclosure participates in the header grid.
- `PublicGamePage` supplies the existing game-specific introduction, canonical rules/controls, new short tips, local-save limitations and real related-game links inside Help. The board stays in the adjacent `zen-game-stage` region.
- `gameHelpContext` reports disclosure state and a portal destination. `GameHelpExtras` lets Sudoku, Pairs, Word Search, Fifteen and Noughts & Crosses retain their existing game-owned statistics in this same disclosure. Their separate Rules dialogs/buttons are removed. Solitaire retains statistics in Game Options; its duplicate Menu → How to Play dialog is removed. Mahjong and Flags gain the same Help entry point as the other six games.
- `App` opens the existing `SettingsPanel` in a `GameDialog` without navigating away or replacing the game. Embedded settings omit their standalone H1. Settings still use the existing provider/storage and effective-preference calculations. Closing restores focus to the opener.

No engines, save serializers, IndexedDB formats, statistics formats, Supabase code, dependencies or PWA registration/update policies changed.

## SEO and future editorial integration

Teaching content remains meaningful prerendered HTML available to every visitor through native disclosure, including with JavaScript disabled. Nothing is supplied only to crawlers. The no-JavaScript explanation and actual library, settings and related-game anchors remain. A closed disclosure removes visual article clutter without removing user access to its content.

Canonical game paths, titles/descriptions, one H1/main, JSON-LD, social metadata, sitemap, robots, aliases, 404 and indexing safeguards retain the M20 implementation. The build verifier now additionally checks that rules and related navigation are inside closed Help rather than outside gameplay. The hydration-equivalence test now iterates all real route objects and checks the intended shell, fixing the array-loop defect recorded in M21A.

No `/guides/` pages or links were invented. When the editorial section is implemented, add a typed list of **published** guide records associated with game IDs and render relevant ordinary anchors inside this Help surface. Guide articles should link back to the existing canonical Play URL. Add only actual published pages to routing/prerender/sitemap; preserve the single app navigation controller and useful static HTML. Keep expanded strategy/examples in those articles while retaining concise rules here. Do not reintroduce an article tail or a second game URL.

## Mobile and accessibility

The workspace uses normal document flow, safe-area padding and dynamic-viewport **minimum** heights. It adds no fixed-height game viewport, sticky controls or zoom restriction. Long game names wrap; game toolbars keep their existing controls. Removed Pairs/Word Search negative shell margins that relied on the former nested padding. Existing legitimate board-level scrolling remains.

Help has a labelled region, native expanded/collapsed accessibility state, keyboard activation, visible focus in every theme, and enhanced Escape/Close Help actions returning focus to its summary. With JavaScript disabled the summary still opens/closes content. Opening/closing Help does not change a game key, board, selection or save session. Display preferences retain the existing dialog keyboard containment, dismissal and focus restoration. Simple Mode still suppresses optional statistics and derives larger text/pieces, high contrast and reduced motion.

## Verification

Environment: Windows, Node **24.22.3**, npm **11.21.3**, headless Edge **158.0.4370.45**. The shell initially selected Node 22.2.0, which cannot run the existing strip-types test command. Verification used the already installed Codex Node runtime via a process-local PATH; no machine runtime configuration or package files changed. Vite's existing Browserslist-age notice remains.

### Full test suite

`npm test`: **230 passed**, zero failures. Includes the new eight-game closed-disclosure contract and corrected all-route hydration-equivalence coverage; unrelated assertions remain intact.

### Typecheck

`npm run typecheck`: passed. The production build also passed project-reference `tsc -b`.

### Lint

`npm run lint`: passed.

### Production build

`npm run build`: passed. All eight lazy game bundles and the new small shared Help supplement bundle are precached; 252 precache entries, approximately 5.30 MiB of unique assets. No production deployment occurred.

### SEO build verification

`npm run verify:seo`: passed. Includes thirteen canonical documents plus the error document, closed Help/content placement, unique metadata, canonicals/social/JSON-LD, sitemap/robots, exact aliases, 404s, final HTML cache revisions/install responses and game assets. Local production-policy output retains nine sitemap URLs; the preview server supplies its noindex header.

### Browser acceptance

`npm run test:seo-browser`: **passed**. Checks all thirteen no-JavaScript shells and opens native Help for all eight games; live hydration, native Help accessibility state, named controls, real moves/answers and save/Continue/history/refresh for every game. Default and Simple Mode layouts are checked at **320, 390, 768 and 1440 CSS pixels**. Closed workspace regions start within the 180px header budget at each default width. This assertion concerns workspace chrome, not the position/size of every playable cell or Flags' deliberate setup.

The tests compare the same mounted board and its position/selection through Help open/close, exercise Enter/Escape and Close Help, and open/close preferences without remounting the board. Solitaire receives a selected card before Help; its card/pile DOM is compared independently of the running timer. Simple Mode is toggled in the actual preferences UI for every game. Existing acceptance retains separate large-text/large-piece/high-contrast/reduced-motion stored preferences, pre-M20 save sessions/statistics, delayed writes and local-profile data.

Additional Solitaire acceptance covers emulated touch stack dragging, mouse dragging and Undo, landscape (844 × 390), and 640 × 450 / 320 × 225 CSS viewports representing desktop 200%/400% reflow. Header targets and the scrollable preferences dismissal remain reachable. CSS viewport emulation is not a claim of physical-device or native-browser-zoom certification.

Offline acceptance still uses Home-only cache setup, all eight games/four utilities and their reloads/aliases, uncached private-response fixtures, a waiting worker, Later and explicit Update now. The same-assets worker fixture remains limited as documented in M20C. Accepted run: no runtime exceptions or console/hydration warnings.

Representative screenshots are kept in ignored `node_modules/.tmp/`: `m21b1-solitaire-390.png`, `m21b1-help-390.png`, `m21b1-word-search-1440.png`, and `m21b1-accessibility.png`. These show the actual built app; no exhaustive screenshot gallery was generated.

### Whitespace and scope

`git diff --check`: passed. Changes remain local on the existing implementation branch. No push, merge, production deployment, Cloudflare setting, analytics, payment or save migration change.

## Local owner review

Use a supported Node runtime (the verified runtime is 24.22.3; avoid the shell's older 22.2.0). From this checkout:

```powershell
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
```

Library: `http://127.0.0.1:4173/`

Start with Solitaire: `http://127.0.0.1:4173/games/solitaire/`

Review phone portrait/landscape and desktop, select/move a card, open/close Help and display preferences, then try the other games. The preview is local and is not a release artifact to upload unchanged to staging.

## Remaining limits and M21B.2 recommendations

- Owner visual acceptance is pending. Stop at M21B.1; do not begin M21B.2 automatically.
- Physical Android/iOS touch/PWA behavior, Safari/Firefox, real screen-reader speech/virtual-cursor isolation, Windows forced colours and native zoom need the existing owner device checklist. The reused `GameDialog` still lacks explicit background `inert`; automated focus containment is not a full assistive-technology certification.
- This shared-shell pass does not solve Mahjong's pre-existing small mobile tiles, Sudoku's phone number-pad distance, Pairs' tall mobile board or Word Search's stacked mobile target list. Address these with game-specific owner-reviewed layout/touch work in M21B.2, preserving engines and save formats. Do not infer comfortable individual targets solely from a passing document-width check.
- Browser automation and screenshots use disposable fixture-only profiles. No real optional-account lifecycle or purchase was exercised.
- Every **M20C-A release gate remains in force**, including separate approval for hosted changes/release, the existing analytics-injection decision, physical-device acceptance, and the stable-origin two-release/different-assets PWA test. This milestone does not waive them or claim to have performed that hosted test.
