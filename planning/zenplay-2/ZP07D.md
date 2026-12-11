# ZP07D — Collectible rewards and personalisation collections

**E brief update — 11 December 2026:** The owner is pleased with the overall direction and authorised proceeding to visual-first polish. This is **approval to proceed, not formal D visual acceptance**. D is committed as `c2848ec`; [E](ZP07E.md) is the current owner review gate. Earlier unconfirmed acceptance gates remain. The original handoff below is historical.

10 December 2026 · Europe/London. Implemented in the existing checkout and branch. **Stop for owner visual and functional acceptance; do not begin ZP07E.** The D brief authorises proceeding from C, distinguished from independently verified C visual acceptance. C is committed as `388ea9a`; B remains approved/committed; A's separate acceptance remains unconfirmed. No commit, push, merge, deploy or publication in D.

## Previews and inspection

[Personal Collections](http://127.0.0.1:4177/collections/) · [Games room](http://127.0.0.1:4177/) · [Solitaire](http://127.0.0.1:4177/games/solitaire/).

[Development-only inspector](http://127.0.0.1:5178/dev/rewards/) has locked, owned and equipped examples, with working in-memory equip/default actions. It never loads/writes player storage, emits gameplay events or grants real ownership. Navigation out of the inspector is suppressed. The fixture module is removed from production chunks, production fixture queries are ignored and `/dev/rewards/` returns 404 in production.

Restart production: `npm run build`, then `npm run preview -- --host 127.0.0.1 --port 4177 --strictPort`. Restart inspection: `npm run dev -- --host 127.0.0.1 --port 5178 --strictPort`, then open `/dev/rewards/`. Local data belongs to its browser profile and origin; a different preview port has separate storage.

## Eight usable accessories

| Accessory / stable reward ID | Genuine requirement | Equips in |
| --- | --- | --- |
| The Laurel / `laurel-back` | A hand well played: win one Solitaire hand | Solitaire card back |
| The Wayfarer / `compass-back` | Room to explore: open three different games | Solitaire card back |
| Twilight cloth / `twilight-felt` | A place at the table: complete one Daily challenge | Solitaire surface |
| Claret velvet / `wine-velvet` | Five recorded game/round completions in total | Solitaire surface |
| Bamboo study / `bamboo-table` | A clear table: clear a Mahjong Turtle | Mahjong surface |
| Porcelain room / `porcelain-table` | A table well spent: finish all three challenges in one edition | Mahjong surface |
| Botanical paper / `botanical-paper` | Everything in its place: solve one Sudoku | Sudoku and Word Search paper/ink |
| The Architect / `blueprint-paper` | New possibilities: improve comparable personal bests in two games | Sudoku and Word Search paper/ink |

The [catalogue](../../src/rewards/catalogue.ts) references the existing achievement requirements and genuine cumulative progression. Replays retain the existing one-challenge credit policy. No unsupported historical statistics, paid collections, currency, scarcity or attendance requirements.

The editorial collection has large live previews, owned/discoverable/in-use filters, latest additions, truthful requirement progress and dates, native accessible detail dialogs, direct equips and restore defaults. Home and Cabinet/Journal navigation link to it. Existing Continue, Daily Table and eight games retain their places. Every shown item is equippable once owned; no unfinished pack is advertised.

## Ownership, equipment and appearance

- IndexedDB remains **database version 3**, using the existing progression store/key. The progression record advances **V3 → V4**, adding an empty equipment map. V1/V2 migration remains supported. Original games, receipts, history, observations, bests, achievements, legacy entitlements and Daily identities are preserved. Malformed/future records remain stored and fail closed.
- Ownership lives in the existing entitlement map. New receipts have an actual `unlockedAt` and explicit `achievement` or `gameplay` source, with the source achievement/requirement ID. Existing keepsake receipts retain their original shape/time. Unknown future reward IDs are retained but cannot become a current selectable item. These are local entertainment entitlements, not secure commercial claims; purchased sources would require an explicit future schema and distinct source type.
- Supported older facts can grant a new reward silently on first use. Such receipts carry `recognisedFromHistory`; the interface says **Added from existing records**, with the date it became available on this version. It does not invent an original historical reward date, replay a toast or create gameplay history. New rewards are not automatically equipped.
- Each slot records a stable reward ID and equip timestamp. Ownership/slot compatibility and equipment changes share one transaction. Locked or incompatible items cannot equip; stored unknown/unowned choices render the free fallback. Repeat awards/equips are idempotent. Failed writes leave prior ownership/equipment intact.
- Existing free settings remain compatible beneath collectible overrides. Solitaire's Appearance and Mahjong's table chooser include live collectible choices; choosing a free back/surface clears the corresponding override. Sudoku/Word Search papers appear in the existing Display dialog (also available in Daily play). Changes never call an engine reset or replace a save/session. Classic, Heritage and all previous free choices remain freely selectable.
- High contrast temporarily uses the accessible presentation, retaining equipment for when it is turned off. Dark puzzle palettes keep light texture artwork suppressed. Missing images retain vector/CSS material fallbacks. There is no new audio or animation requirement.
- Combined achievement/reward unlocks share one polite, focus-preserving notice with an emblem, accessory preview and optional collection link. It waits for completion dialogs and pauses while being read. Durable receipts prevent repeated terminal sessions from awarding or notifying again.

## Reset and deletion

**Restore appearance defaults** clears collectible equipment, restores free default backs/surfaces/paper, and keeps ownership. Settings' **Reset preferences** also clears equipment while retaining owned accessories. **Reset progression** explicitly removes earned accessories/equipment alongside achievements/history/challenge results, restores the underlying free choices and retains session receipt tombstones. It preserves game saves, separate statistics and free artwork. Clearing all browser site data removes ownership, equipment and tombstones as well. There is no account upload or automatic sync.

## Artwork expansion

[Exact original artwork specification](../../assets/rewards/README.md): individual back canvases, seamless table/Mahjong textures, puzzle papers, future Mahjong face assets and preview art, source/delivery paths, naming, dimensions, budgets and provenance. The current catalogue uses two small original SVG backs and six CSS materials, with [provenance](../../assets/rewards/provenance.json) and pending owner visual approval. Existing approved art was not regenerated.

`npm run assets:rewards -- --check` is read-only; `--only=<reward-id>` supports incremental delivery. The CLI reuses Sharp and the Cabinet pipeline's hash/path/atomic-write helpers. It preserves originals/unrelated output, skips unchanged verified files, validates approval/provenance/canvas/alpha/budgets and keeps previous deliveries on errors. Live product previews use the same cosmetic artwork/material; importing art never grants or equips a reward. Unsupported future face packs/promotional covers are explicitly documented as future renderer work.

## Verification and evidence

- **279 unit tests passed**, including all eight reward paths through genuine achievement/gameplay evidence, deterministic Daily fingerprint, migration, silent historical recognition/direct entry, wrong-slot/locked equip rejection, ownership/equipment retention, duplicate sessions, failed commits and reset receipts.
- **2 reward-artwork tests and 3 existing achievement-artwork tests passed**: original preservation, incremental delivery, exact output geometry, budgets, provenance/approval/path rejection, wrong canvases and read-only checks. Empty owner-import manifest validates cleanly; no placeholder rasters were generated.
- `npm run test:rewards`: **8 focused production/DEV browser groups and 7 responsive/text layouts**, covering fresh/returning data, real offline fifth-finish unlock, one combined notice, in-game equips with exact save/session preservation, free choices/Heritage, missing art, both themes, high contrast, forced colours, reduced motion, keyboard modal/focus return, 320–1440px, text through 400%, offline equips/reloads, reset/deletion and memory-only fixture isolation. [Machine-readable checks](evidence/zp07d/checks.json).
- Final lint and production build passed. SEO/identity verification and the existing all-eight-game browser suite cover private utility routes, hydration, saved games/statistics, controls, preference reflow, offline assets and waiting-worker update safety. Logs are in [evidence/zp07d](evidence/zp07d/).

Exactly three representative D captures: [desktop collection](evidence/zp07d/collections-desktop.png), [dark phone detail](evidence/zp07d/collections-phone-detail.png), [equipped Solitaire](evidence/zp07d/solitaire-equipped.png). Fixtures use synthetic data and a frozen 14 December clock in disposable profiles; these are not owner playing records.

## Review and retained release gates

Review accessory appeal/readability, collection composition and copy, actual game equips, phone comfort, free/default selection and restrained combined feedback. **D is implemented, not owner accepted.** E remains unstarted.

Retain every earlier gate: physical iOS/Android/tablet and real browser zoom; assistive technology/screen-reader and older-player comfort; original artwork approval/provenance and import payload review; remaining G3/G4 polish acceptance and the recorded Solitaire thumbnail issue; production indexing and privacy/analytics decisions; native installation/stable-origin two-release PWA update acceptance; account/sync/payment decisions and release testing. Emulated input, local workers and synthetic fixtures do not close those gates. No deploy, publish or merge.
