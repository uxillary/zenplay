# Nonograms — 16 December 2026

Owner requested the next game after accepting the expanded weekly journeys. This local candidate adds Nonograms as the tenth game, with its own homepage illustration, original pixel-leaf icon, install manifest, guide and illustrated Help. Existing game order is preserved; the last desktop card spans the library, and phones use five pairs of cards.

## Play

- Six 5 × 5 pictures and four 10 × 10 pictures. Frozen IDs and a content fingerprint protect saved puzzles. Every picture is solved completely by the test's line-deduction solver without guessing; each therefore has a unique solution.
- Fill, Mark empty and Erase; tap again to toggle a mark. Undo keeps up to 100 changes. Hint reveals one square and stays counted after Undo. Check detects contradictions against clues without comparing to the hidden answer. Line ticks mean the current filled runs match that line's clues.
- Names and thumbnail answers are revealed after completion. Crosses on empty squares are optional. The picker remembers completed pictures through existing statistics.
- Arrow navigation, Enter/Space, X and Delete/Backspace; 45px minimum normal square targets, larger pieces, dark/high contrast and a horizontally scrollable larger grid with sticky row clues. No timer.

## Saves and integration

Nonograms uses its own save namespace and exact state/history restoration. Completion first writes a solved snapshot, records statistics and progression with session deduplication, then retires that save. Unknown/newer saves remain untouched until the player explicitly confirms replacement. Choosing another picture confirms before discarding unfinished work.

Progress is included in the existing statistics, Journal and general achievement paths, without changing achievement thresholds. Local favourites work; hosted account favourites remain disabled for this new ID, like FreeCell. No Daily or weekly Nonograms adapter has been added. The retained original homepage comparison explicitly freezes its nine-game roster; its updated hash records that preservation change. The App integration is also an approved exception in its source-baseline check.

## Verification

- 58 focused unit checks passed: picture deduction, engine/history, validation, progression, navigation, identities and continuity. All original icon dimensions remain checked; the new vector master is 512 × 512.
- Production build and relevant ESLint passed. SEO verification passed for all 58 documents, aliases, sitemap and final offline precache revisions.
- [Focused real Edge browser checks](evidence/nonograms-20261216/checks.json) passed: native touch controls/pan, keyboard, Hint/Check, exact reload/home resume, cancellation, real 5 × 5 and 10 × 10 completions, one result per completion, Help, large pieces, doubled text, future-save preservation/replacement and production service-worker offline reopening. The existing Solitaire save remained identical.
- [Permanent Solitaire regression](evidence/nonograms-20261216/solitaire/results.json): all eight groups passed, no new Solitaire captures.
- [Existing games-room browser suite](evidence/nonograms-20261216/homepage/checks.json) passed: all ten cards, favourites, saved sessions, records, 320–1440px reflow, enlarged text, contrast, offline and storage fallback. No additional captures.
- Three game captures were inspected: [phone](evidence/nonograms-20261216/small-phone.png), [reveal](evidence/nonograms-20261216/picture-revealed.png), [larger dark grid](evidence/nonograms-20261216/larger-dark-phone.png).

Run `npm run test:nonograms` against a normal production build, or set `ZENPLAY_TEST_BUILD_DIR` to an isolated build. No Git commit, push or hosted publication. Physical-device and owner/release acceptance remain open; hosted continuity has not been exercised with this game.
