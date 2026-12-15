# Organic discovery follow-up — 14 December 2026

Five additional original pages cover useful gaps in the first six-page batch. They use the existing Discover reading cards and article frame. The first six search cards retain their order; the original hero, field guides and first three reading cards stay in place. No homepage, navigation or playable game layout is changed. The only new CSS selects the new teaching diagrams inside `.zp-editorial`.

## Topic choices

Public search research and ZenPlay's actual features informed these choices. There are no keyword-volume, ranking-difficulty or conversion forecasts. The eight existing guides own general rules; these articles answer distinct questions and link readers back to a relevant game.

| New URL | Intent and value | Destination |
| --- | --- | --- |
| `/discover/word-search-tips/` | Finding backwards/diagonal words, scanning systematically and selecting on a phone without dragging; original illustrated LEAF example | Word Search |
| `/discover/fifteen-puzzle-last-two-tiles/` | Understanding the last-two-tiles problem; impossible 14/15 swap versus a demonstrated legal three-move finish | Fifteen Puzzle |
| `/discover/tic-tac-toe-strategy/` | Wins, blocks and forks; why neither side can force a win against perfect play; same-device two-player practice | Noughts & Crosses |
| `/discover/learn-country-flags/` | Learning a region at a time, distinguishing similar flags, reviewing misses and reversing the question | Flags Quiz |
| `/discover/daily-puzzle-games/` | Choosing daily puzzles without missed-day pressure; archive dates, separate ordinary/daily saves and offline preparation | Daily Table |

The last four games were lightly covered by the first search batch. Daily Table had only a noindex utility route; its new stable article provides a useful indexable explanation while leaving the personal/date/query runtime screen noindex. It does not generate a thin search page for every date or index private records.

The Fifteen article deliberately explains one exact impossible arrangement and one verified finish. It does not pretend to give a complete algorithm for every scramble. The Tic-Tac-Toe article explains a fork without promising an automatic win. Flags guidance makes no cognitive/health claims. All pages describe the actual free browser game and installation model.

## Discoverability and installation paths

- Static HTML contains each answer, worked example and play/install links before JavaScript runs. The existing shared renderer applies unique titles/descriptions, self canonicals, social metadata, English/x-default alternates, Article and breadcrumb data.
- Five routes join sitemap, canonical redirects and offline precache automatically. The public sitemap contains 32 URLs: Home, eight games and 23 editorial routes. Preview-host protections and private utility noindex remain.
- The relevant existing guides link to their new problem-specific articles. Related articles point to useful follow-ups; the Daily article has a dedicated **Open the Daily Table** action rather than sending everyone to an ordinary Sudoku.
- The game and guide search titles include **15 Puzzle** and **Tic-Tac-Toe**, alongside the existing names where useful. Page headings, game names in the interface, routes and boards are unchanged.
- The new diagrams are original HTML/CSS, small and responsive, with complete text descriptions, captions and a double-border highlight that does not rely only on colour. No external imagery, font, tracker or widget is needed.
- No analytics or growth-event recording is enabled. Browser installation remains the download route; no fictional app-store listing, ratings or installation totals are added.

## Verification and evidence

Fresh evidence is isolated under `evidence/organic-discovery-followup-20261214/`; the first batch's evidence is retained. Three new content-accuracy tests use existing engines to establish that the Fifteen swap is impossible, the supplied finish consists of three legal slides, the Tic-Tac-Toe fork is reachable and wins after any legal O reply, and the Word Search diagonal spells the intended word.

During verification, concurrent work introduced and registered a FreeCell draft in the shared workspace, while unrelated profile work also changed. Its in-progress TypeScript guard initially blocked the shared build. This task does not modify that work. To keep the SEO review reproducible, checks use a frozen source snapshot of the eight-game Git baseline `47ea3451a225114019f96cc3ce305e7617d88dfc` with the fourteen explicit SEO overlays from both batches. `source-snapshot.json` records its location and SHA-256 hashes. The snapshot is a local review artifact, not a deployable production configuration. Results below qualify this exact eight-game/SEO combination and do not qualify the concurrent FreeCell integration.

The frozen review snapshot passes production build, all 412 unit tests, typecheck/lint, generated SEO checks, 23-route editorial browser/offline checks (119 responsive/enlarged-text layouts), acquisition navigation and eight permanent Solitaire design groups. Three new screenshots were inspected: phone Word Search and Fifteen diagrams, and the desktop Tic-Tac-Toe fork. Final logs and `verification.json` record the exact qualification. The first batch's all-eight-game gameplay/save/offline/update browser acceptance remains reusable: this follow-up changes no game code, save format, update handling or service-worker configuration.

Setup observations: the initial shared build hit the in-progress FreeCell type errors; the first snapshot was placed under `node_modules`, where Node refuses TypeScript stripping, so it was moved to the dedicated review folder. Its ignore policy was then aligned with the repository before final build/browser runs. An initial editorial CDP navigation timeout and an early snapshot Solitaire layout assertion were followed by successful final runs. These intermediate failures are not represented as production defects or as successful checks. The source snapshot is for scope isolation; retain the established publication/configuration gate.

## Getting traffic after publication

The implementation remains local. The first batch was also local at the end of its task. Both need the existing scoped publication approval before search engines can discover the new public documents. Preparing more local pages does not itself create organic traffic. Preserve the current production account, star, privacy and analytics settings in any future approved release; a default local build is not a production replacement candidate.

After approved publication:

1. Check the actual public responses, canonicals and robots headers; submit/recheck the production sitemap in the existing Search Console property. Inspect representative new pages. Search Console has not been accessed here and indexing is not established.
2. Compare queries, impressions, clicks and CTR by topic after there is meaningful data. Review in roughly 28-day windows, allowing longer for indexing. Distinguish search discovery from completed game launches and web-app installations; this change adds no install attribution.
3. Use these pages as helpful link destinations. The Word Search direction example can accompany a puzzle-learning explanation; the 15-puzzle parity example can support a maths/puzzle discussion; the Tic-Tac-Toe fork can illustrate a strategy lesson; the flags method can support geography practice. Include a useful answer in any owner-authored post, follow the venue's promotion rules and link to the exact relevant page. No posts, emails or submissions have been sent.
4. A compact owner-recorded demonstration of an example can make a future social post or tutorial more useful. Prepare original demonstrations and community-specific copy before any explicit publication request; do not mass-submit the site to unrelated directories or buy backlinks.
5. Use actual query data to improve the strongest answers and their titles. With these two batches covering all eight games and major offline/install needs, publication, discovery checks and feedback now have more immediate value than selecting another arbitrary page count.

## Research references

Checked 14 December 2026. Copy and diagrams are original; engine tests validate the teaching examples against this implementation.

- [Google: crawlable links and descriptive anchors](https://developers.google.com/search/docs/crawling-indexing/links-crawlable) — connections among answers, guides and playable games.
- [Google: helpful, reliable content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) — useful original explanations for the actual audience.
- [Chris Calabro / UC San Diego: Solving the 15-Puzzle](https://cseweb.ucsd.edu/~ccalabro/essays/15_puzzle.pdf) — solvability/parity context; the diagram's specific positions and moves are checked with ZenPlay's engine.
- [Wyndham City: making a Word Find](https://www.wyndham.vic.gov.au/sites/default/files/2021-03/How%20to%20make%20a%20Word%20Find.pdf) — straight directions, backwards and diagonal placements; the LEAF diagram is newly authored.
- [Tic-Tac-Toe overview](https://en.wikipedia.org/wiki/Tic-tac-toe) — optimal-play draw context; the actual fork is checked with ZenPlay's engine.

No deployment, provider configuration, migration, paid promotion, Git publication or analytics change is included. Existing visual/device and broader release gates retain their recorded status.
