# ZP05B — Premium Sudoku and Word Search

**Owner visually accepted — 10 December 2026**, explicitly in the ZP05C brief. This supersedes the original stop/pending statements below. Physical-device testing, artwork provenance, production indexing/privacy and release-level PWA acceptance remain open. ZP05C is authorised locally; no commit, merge, deploy or publication is authorised.

10 December 2026 · Europe/London. Implemented locally on the supplied `main` development checkout. **ZP05A.1 is owner visually accepted. Stop after ZP05B for owner visual acceptance.** No deployment, publication, merge, dependencies or backend changes.

## Local previews

[Sudoku](http://127.0.0.1:4187/games/sudoku/) · [Word Search](http://127.0.0.1:4187/games/word-search/). Both return HTTP 200 from the running local production preview. Restart with `npm run preview -- --host 127.0.0.1 --port 4187 --strictPort` after `npm run build`.

## Delivered

- Shared puzzle stationery: warm paper, quiet page edges, restrained ink, serif headings, slim progress rules and richer dark paper. Reuses the accepted game header, Display/Help, toolbars, icons, dialogs and completion seal. Styles are scoped to the two puzzles; accepted Solitaire and Mahjong designs are untouched.
- Sudoku: more deliberate grid weight and number proportions, separate given/entered ink, related-region and matching-number highlights, inset selection, legible pencil notes and underlined mistakes with accessible invalid/read-only states. Board scales to comfortable desktop/landscape dimensions and fills phone width without edge clipping. Notes, Erase, Undo and Hint sit with the keypad; Hint selects its cell. Remaining-number indicators come from current counts, never disable entry or claim solution validity; checks require nine placements without direct conflicts. Calm statistics hides these counts. Optional **This visit** timer counts visible-page time, pauses for puzzle/help dialogs, resets on reload/new puzzle, and follows Timer/Calm statistics preferences; no save-age estimate or schema migration.
- Word Search: grid, theme, compact progress and word list share one sheet. Adjacent desktop list becomes compact wrapping groups below the phone grid. Continuous outlined trails follow horizontal, vertical and diagonal words, including overlaps; live amber dashed selections differ from completed muted trails. Found letters also gain underlines; list items gain checks and strike-throughs; overlapping letters announce every found word they belong to. Brief ink transitions respect reduced motion. Completion uses the shared seal and polished copy.
- Pointer tracing captures the active primary pointer, checks hits inside this board, supports touch/reverse directions, clears on cancellation/lost capture and cancels releases outside the grid. Pinch zoom stays available; page scrolling starts outside the letter grid. Tap endpoints, keyboard arrows/Enter/Space/Escape and hints remain. Removed the previous sentinel fallback that produced a phantom selection path after clearing.
- Puzzle engines/generation, difficulty choices, bundled puzzle IDs, schema-1 saves, statistics, undo and hint rules remain intact. Other games, offline/PWA, account/payment and SEO code are unchanged. Audio and progression remain ZP08/ZP07.

## Verification

Passed: 241 unit regressions, lint, TypeScript/SSR/production/PWA build, SEO build verification and the all-eight-game gameplay browser regression. The latter includes Sudoku keyboard/touch entry, notes/erase/undo/hint, modal isolation and focus return, difficulty cancellation, left-handed layout, 320–1440px/landscape geometry, text scaling up to 400%, dark/high contrast/forced colours/reduced motion, a real Sudoku endgame from an existing schema-1 save, one statistics update, and service-worker offline play/resume. No runtime exceptions. Build retains the existing stale Browserslist data and Node module-register deprecation warnings.

`npm run test:puzzles` adds both themes at 320/390/768/1280 and 844×390, 400% text reflow, ≥44px number keys, three-column desktop keypad, all eight actual mouse tracing directions, reverse touch dragging, cancellation/outside-board release, tap endpoints, keyboard selection, overlapping word trails and accessible labels, schema-1 reload continuity, real Word Search completion/statistics and actual production-worker offline reload/discovery/resume. [Focused results](evidence/zp05b/checks.json). Development-only variant: `ZENPLAY_PUZZLES_DEV=1`. Existing isolated Edge/CDP helper; no new packages.

Four representative views retained: [Sudoku desktop](evidence/zp05b/sudoku-desktop.png), [Sudoku mobile/dark](evidence/zp05b/sudoku-mobile.png), [Word Search desktop](evidence/zp05b/word-search-desktop.png), [Word Search mobile/dark](evidence/zp05b/word-search-mobile.png). Visual inspection corrected desktop keypad wrapping; only that changed view was refreshed. No standalone review website or other captures.

## Outstanding polish and release gates

- Closed: owner visual acceptance of ZP05B, including its Sudoku and Word Search presentation, explicitly received on 10 December 2026. Release acceptance remains separate.
- Physical iOS/Android portrait/landscape, one-handed reach, letter hit precision, pinch zoom, real browser zoom and assistive-technology/older-player comfort. Dense puzzle cells retain spatial board sizing; text and controls can grow and the page may scroll at enlarged sizes.
- Artwork provenance confirmation; production indexing/privacy decisions; release-level installed-PWA acceptance, including stable-origin two-release update/save continuity.
- Previously unreproduced intermittent blank card-back thumbnails: retain owner-browser follow-up from ZP05A.1.
- The four remaining game transformations now belong to the explicitly authorised [ZP05C delivery and backlog](ZP05C.md). Achievements/daily/progression, audio and release work remain later milestones; ZP05B visual acceptance does not close their gates.
