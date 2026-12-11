# ZP07E — Visual-first experience and progression polish

11 December 2026 · Europe/London. **Implemented for owner acceptance; stop before ZP08.** The owner approved proceeding from D, separately from formal D visual acceptance. A remains unconfirmed, the earlier C approval-to-proceed distinction remains, and B remains approved/committed. D is committed as `c2848ec`. No E commit, push, merge, deployment or publication.

[Games room](http://127.0.0.1:4177/) · [Daily Table](http://127.0.0.1:4177/daily/) · [Cabinet](http://127.0.0.1:4177/achievements/) · [Journal](http://127.0.0.1:4177/journal/) · [Collections](http://127.0.0.1:4177/collections/).

## What changed

- **Home:** Continue stays first; quieter favourites/library, illustrated Daily progress and three compact personal links. Repeated taglines, empty-state explanations and promotional headings are removed. Older totals and introductory help remain in disclosures.
- **Cabinet:** larger emblems, five-column desktop shelves, concise browse names, check seals and labelled visual progress. Full requirements, dates and record context are in selected details.
- **Collections:** large actual material/back previews, explicit Owned/In use states, short locked requirements, visual progress and direct equip/free actions. Latest additions now have thumbnails; dates and fuller descriptions sit in details.
- **Daily Table:** a date-card heading, illustrated completion markers, compact Play/Resume entries and calendar-style archive dates. Archive/replay/date information remains available in Help.
- **Journal:** real recorded-date tiles, game stamps, emblem milestones, compact results and bests. Undated emblems and overlapping older totals stay clearly separate, with contextual explanations.
- **Appearance and feedback:** accessories expand on demand, with equipped names visible in the disclosure. All eight game finishes share a restrained vector wreath and concise genuine results. Combined unlock notices lead with artwork and keep descriptions available to screen readers; enlarged notices scroll within the viewport.

## Before/after evidence

Default visible words, using the same synthetic returning player and fixed viewport:

| View | Before | After | Reduction | Comparison |
| --- | ---: | ---: | ---: | --- |
| Home | 295 | 142 | 52% | [Image](evidence/zp07e/home-comparison.png) |
| Daily Table, phone | 131 | 99 | 24% | [Image](evidence/zp07e/daily-comparison.png) |
| Cabinet | 476 | 179 | 62% | [Image](evidence/zp07e/cabinet-comparison.png) |
| Collections | 396 | 154 | 61% | [Image](evidence/zp07e/collections-comparison.png) |

Exactly four comparison images, assembled from original screenshot pixels. Counts exclude decorative/assistive-only text and closed disclosures, while retaining text below the fold. These are fixture-specific comparisons, not a claim about every player state. The disposable profile uses a frozen **14 December 2026** test clock; none of its activity is owner history or written to an owner profile.

## Truthful progress and preservation

All **27 achievement IDs/requirements and eight reward IDs/requirements remain unchanged**. One-result accomplishments and early accessories stay approachable; longer goals remain comparable improvement, varied play and cumulative Daily Tables, without streak loss or attendance pressure. Already collected items keep their dates and ownership. Locked Daily-linked rewards now lead to Daily play, and The Architect leads to an eligible game still needing an improvement; owned items lead to a compatible game. These correct next actions without changing unlock rules.

There is no data migration: progression remains V4 in the existing version-3 database. Game engines, ordinary/challenge save formats, durable receipts, ownership/equipment, deterministic V1 challenge content, approved artwork, account infrastructure and dependencies are unchanged. No new backend, paid feature, audio or raster art. Dedicated game guides, canonical public routes and private noindex separation remain intact.

## Verification

- **280 unit tests**, lint and the final production build passed. The added behavioural check covers eligible locked/owned reward destinations; existing tests still exercise all 27 unlock paths, rewards, deduplication, migration and deterministic content.
- [Focused visual checks](evidence/zp07e/checks.json): 7 groups, 30 layouts across the five personal surfaces; 320/390/768/1440px, text through 400%, 44px progression targets, keyboard details/focus return, truthful Journal dates/units, dark/high contrast/forced colours, exact saved-state preservation, concise real completion/feedback and offline reloads.
- [Reward regression](evidence/zp07e/reward-regression/checks.json): 8 groups, 7 layouts; real offline unlock/equip, one combined notice, repeated-session deduplication, in-game choices, missing-art fallback, reset/deletion and memory-only DEV inspection. No additional screenshots.
- Final all-eight-game browser regression, SEO build and game/PWA identity checks passed; no runtime exceptions or hydration warnings. Logs are under [evidence/zp07e](evidence/zp07e/).

## Permanent direction and owner artwork

[Design principles](design-principles.md) now carry the permanent visual-first rule: artwork, concise name/state/action, truthful compact progress, and contextual detail; never smaller type, ambiguous icons or crawler-only text. [Three prioritised artwork requests](../../assets/rewards/ZP07E-artwork-requests.md) specify exact existing-slot filenames, canvases, palettes, safe areas, delivery budgets and provenance. Existing vectors and pipelines remain the fallback.

Restart preview after a build: `npm run preview -- --host 127.0.0.1 --port 4177 --strictPort`. The existing [memory-only accessory inspector](http://127.0.0.1:5178/dev/rewards/) remains available through `npm run dev -- --host 127.0.0.1 --port 5178 --strictPort`.

## Retained gates

Owner acceptance of E is pending. Earlier unconfirmed acceptances are not closed. Retain physical iOS/Android/tablet and real zoom, assistive technology/screen-reader and older-player comfort, artwork approval/provenance, remaining G3/G4 polish and the recorded Solitaire thumbnail issue, production indexing/privacy/analytics decisions, native installation/stable-origin two-release PWA acceptance, and account/sync/payment decisions and release tests. Emulation does not close those gates. **No ZP08, deploy, publish or merge.**
