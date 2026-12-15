# Weekly puzzle journeys · 14 December 2026

The owner selected weekly puzzle journeys after the homepage/navigation polish and FreeCell expansion. This is a local implementation at `/journeys/`, with a homepage invitation, shared Menu destination and a keepsake shelf in Collections.

## Experience and rules

- Four stops are open together: themed Word Search, six-pair Pairs, Easy Sudoku and a gentle Fifteen puzzle. Any order, unlimited replays, no day locks, no streaks and no deadline.
- Editions begin on Monday in UTC, starting **14 December 2026**. Garden, Shore and Woodland scenes rotate. Past journeys remain available, with an archive/date picker once older editions exist. An active game carries its explicit week and stop in the URL and cannot rotate into another puzzle at midnight or a week boundary.
- The V1 schedule, puzzle IDs, seeds and generators are frozen. Bundled Sudoku/Word Search puzzles rotate; this is not a promise of a newly authored unique grid every week. Twelve representative editions and their initial game states have a regression fingerprint. Future versions must retain V1 edition/link resolution.
- Finishing all four stops earns one dated illustrated keepsake per edition. It appears automatically in Collections and can be saved as a self-contained SVG. It contains no player name, account or payment data. Previewing the artwork grants no completion. Replays retain the first completion and cannot duplicate the keepsake.
- Journey saves are independent of ordinary and Daily Table saves. Genuine first finishes count in general play records; they do not grant Daily Table accomplishments or replace ordinary personal bests. The Journal distinguishes journey stops and retains completed journeys from durable receipts even after recent history is pruned.

## Implementation and preservation

The existing four game engines and challenge ports are reused. Additive `journeyWeek`/`journeyStep` metadata and a distinct `journey/...` challenge namespace identify each attempt. There is no new IndexedDB store/schema, reward-equipment slot or commercial entitlement. Keepsakes derive from four supported completion receipts for the same edition.

Daily date helpers were extracted unchanged. `supportedDailyChallenge` preserves the Daily-only reward/table boundary while `supportedChallenge` accepts supported Daily or journey definitions. The frozen Daily fingerprint and existing unit checks pass. Unknown/future saves remain intact until an explicit reset/clear action. The Settings action now discloses that it clears both kinds of unfinished challenge attempts, and that completed keepsakes remain. Progression reset explicitly includes journey keepsakes; privacy copy discloses the new local/supported continuity records.

Only presentation/back labels were parameterised in shared game chrome and completion controls. Solitaire card geometry, collections, face defaults, dragging, appearance and gameplay code are unchanged. The weekly page has its own CSS and original self-contained vector scenes. Static Home remains date-independent; the live homepage invitation loads after the application starts.

Continuity validation accepts the new challenge records through the existing document format. No new hosted qualification is claimed. Older application versions may reject unknown challenge identities rather than overwrite them; release/update compatibility and actual cross-device verification remain part of the existing hosted/release gates.

## Review and evidence

New evidence is isolated under [weekly-journeys-20261214](evidence/weekly-journeys-20261214/). Earlier evidence remains intact.

- [Fresh desktop journey](evidence/weekly-journeys-20261214/journey-1440.png) and [phone journey](evidence/weekly-journeys-20261214/journey-390.png).
- [Completed phone journey](evidence/weekly-journeys-20261214/journey-complete-390.png) and [earned keepsake in Collections](evidence/weekly-journeys-20261214/keepsake-collections-1440.png).
- [Actual downloaded SVG](evidence/weekly-journeys-20261214/zenplay-journey-2026-12-14.svg), [browser checks](evidence/weekly-journeys-20261214/checks.json) and [unit output](evidence/weekly-journeys-20261214/unit-tests.log).

`npm run test:journeys` completes all four actual game engines in a different order, saves/resumes a partial attempt, checks exact replay, downloads and compares the SVG, verifies Collections, reopens offline through the production worker, crosses a week boundary, returns to the completed archive, preserves unknown saves and confirms safe challenge-save clearing. Four representative screenshots were inspected. Responsive checks cover 320/360/390/430/768/1440, enlarged text and display modes.

Seven new model/integration groups and the full 430 application/function tests pass. Typecheck, lint, production build and SEO pass. The existing Daily suite passes six groups covering four real engine completions, migration, midnight, archive, replay and offline; the shared navigation suite passes 36 routes; all eight permanent Solitaire design groups, six artwork pipeline tests and the original eight-game gameplay/offline checks pass. A final focused fixture review verifies the compact postcard shelf and inline Save control after the full real-engine qualification; its separate results are recorded in `gallery-review.json`.

Owner visual/human-play, physical-phone and installed-PWA comfort acceptance remain open. This is a local candidate; no commit, push, publication, provider change, hosted migration, account requirement, analytics or payment change is included. Existing programme gates remain in force.
