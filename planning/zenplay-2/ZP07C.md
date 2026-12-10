# ZP07C — Achievement Cabinet and Playing Journal

**D brief update — 10 December 2026:** The owner requested progression to the next milestone. Approval to proceed from C is recorded; this is not independently verified C visual acceptance. C is committed as `388ea9a`. [ZP07D](ZP07D.md) is the current review gate; ZP07A acceptance remains unconfirmed and B remains approved/committed. The original C handoff below is historical.

10 December 2026 · Europe/London. Implemented in the existing checkout and branch. **Stop for owner visual and functional acceptance.** The C brief confirms ZP07B owner approval and commit; ZP07A's separate acceptance remains unconfirmed. No commit, push, merge, deployment or publication in C.

## Running previews

[Achievement Cabinet](http://127.0.0.1:4177/achievements/) · [Playing Journal](http://127.0.0.1:4177/journal/) · [Games room](http://127.0.0.1:4177/).

To restart: `npm run build`, then `npm run preview -- --host 127.0.0.1 --port 4177 --strictPort`.

## Delivered

The Cabinet presents **27 achievements** on enamel-and-brass shelves, grouped into first accomplishments, game accomplishments, exploration, personal improvement and Daily Table play. Each has a stable semantic ID, name, real requirement/progress, known unlock date or explicit undated recognition, and keyboard-accessible details. Filters keep the full collection discoverable. The [functional catalogue](../../src/progression/catalogue.ts) is authoritative; tests exercise every requirement and one-time unlock. No arbitrary consecutive-day goals or penalties for absence.

The Journal combines recent real gameplay, distinct outcomes, comparable bests, permanent first Daily challenge/table receipts and known achievement unlocks. UTC date and event filters provide calendar-based browsing. Game records keep older undated statistics separate from progression totals; overlapping totals are never added together. Flags practice is learning, scored quizzes show correct/questions, and computer losses/draws/two-player results retain their actual meaning. No invented durations, wins or historical dates. Empty and legacy-only histories remain useful.

Home adds two compact links and genuine counts inside the existing personal journey. Ordinary Continue, the Daily Table and all eight games retain their places. New achievement feedback groups simultaneous unlocks into one restrained emblem notice, waits until completion dialogs close, preserves focus, pauses while being read and suppresses duplicates. There is no sound or movement requirement; reduced motion, high contrast and forced colours are supported.

## Data and preservation

- IndexedDB remains database version **3**, with existing stores and keys. The progression record alone advances **V2 → V3** (V1 also supported). Three small sets retain observed Sudoku grades, Pairs sizes and comparable best improvements after recent history expires. Migration derives only explicitly retained evidence; aggregates cannot establish a missing grade or improvement.
- Existing unlock timestamps, receipts, entitlements, game aggregates, history and challenge/table identities are preserved. Previously supported accomplishments newly recognised by the expanded catalogue receive `recognizedAt`, with **no invented original unlock date**, dated Journal entry, toast or reward grant. Recognition also runs before events reached through direct game links. Reading a fresh collection creates no fictitious player activity.
- Recent gameplay history remains bounded to **100 events**, rather than promising a complete lifetime diary. Known unlocks, current bests and first challenge/table receipts persist independently. Recognition dates are explained outside the dated pages. Malformed/future schemas fail closed and remain stored.
- Original event receipts remain durable. Repeated terminal callbacks/session replay cannot add another completion or award. Ordinary and challenge saves, existing statistics/settings, deterministic Daily V1 content and catalogue fingerprint are unchanged. Classic and Heritage remain free; only the prior reward interfaces/descriptors exist. New cosmetic entitlements remain ZP07D.
- Cabinet/Journal are **noindex utility routes**, excluded from the public sitemap and game structured data; root ZenPlay/PWA identity is retained. No backend, account, payment, audio, analytics or accepted gameplay redesign was introduced.

## Original artwork handoff

The [exact generation specification](../../assets/achievements/README.md) includes all 27 individual concepts and explicit optional 4×4 sheet cells, palette, canvas, transparency, safe area, optical centre and provenance fields. Sources go in `assets/achievements/source/`; approved 512px WebP deliveries go in `public/achievements/` with a 45,000-byte per-emblem limit. No raster placeholders or owner originals were generated.

`npm run assets:achievements -- --check` validates without writing. `npm run assets:achievements -- --only=first-finish` processes a supplied, approved item incrementally. Hashes/recipe skip unchanged verified outputs; invalid items preserve prior deliveries; original files are read only. Stable artwork references stay independent of requirements. The cohesive original vector emblems remain accessible decorative fallbacks for missing or failed images. Actual owner art/provenance and release payload review remain pending.

## Verification and review evidence

- `npm test`: 274 passing tests, including all 27 genuine unlock paths, V1/V2 migration, silent recognition/direct entry, missing evidence, durable receipts and Daily fingerprint checks.
- `npm run test:achievement-artwork`: 3 passing tests covering incremental delivery, source preservation, approval/provenance/path validation, exact canvases/cells and read-only check mode.
- `npm run test:collection`: production Edge/PWA checks for fresh/legacy-only/populated views, real two-slide completion, repeat terminal session, notification deferral, real timestamps, saved data preservation, filters, native modal keyboard/focus, both themes, forced colours/reduced motion, 320–1440px and text through 400%, private metadata and offline reloads. [Machine-readable checks](evidence/zp07c/checks.json).
- Final lint, production build, SEO/identity checks and the existing all-eight-game browser regression are recorded alongside the checks. Browser fixtures use a frozen 14 December test clock and synthetic data in disposable profiles; captures do not represent the owner's playing history.

Only three representative C captures: [desktop Cabinet](evidence/zp07c/cabinet-desktop.png), [phone detail in dark mode](evidence/zp07c/cabinet-phone-detail.png), [desktop Journal](evidence/zp07c/journal-desktop.png).

## Acceptance and retained release gates

Owner review: collection composition and language, earned/discoverable distinction, detail clarity, Journal hierarchy, unknown-date explanations, phone comfort and restrained feedback. C is implemented, **not owner accepted**. Stop here before D.

All earlier gates remain: physical iOS/Android/tablet and real zoom; screen-reader/assistive-technology and older-player comfort; owner artwork approval/provenance; remaining G3/G4 visual/polish acceptance and recorded Solitaire thumbnail issue; production indexing and privacy/analytics decisions; installed/stable-origin two-release PWA update acceptance; account/sync/payment decisions and release testing. Emulation and local worker checks do not close those gates. No deploy, publish or merge.
