# Organic discovery: useful logic practice — 17 December 2026

The owner requested further organic entry points that can lead readers into playing/installing ZenPlay, while preserving the current site layout.

## What was implemented

**New URL: `/discover/nonogram-overlap-technique/`.** A substantial worked overlap lesson answers how to find a Nonogram move without guessing. Its original practice tool accepts 5- or 10-square lines, custom clues and unknown/filled/empty marks. It uses the actual game's line-pattern rules to inspect every valid arrangement, show the earliest/latest possibilities and identify certain cells. It handles multiple groups and gaps, zero clues, invalid input and contradictions without inventing an answer. The article explains the limits of line-only deductions and the difference between Check and Hint in ZenPlay.

**Improved existing URL: `/discover/mahjong-free-tiles/`.** A native keyboard-operable schematic lets the reader change left/right neighbours and an overlapping upper tile. Whether the Target is free comes from the actual Mahjong engine, including the layer offset. It explains why a clear side cannot override a covering tile and why both matching partners must be free. Keeping this improvement on the existing question's URL preserves its established links and avoids a duplicate article.

These are first-party teaching tools, separate from saved games. The Nonogram result diagrams fit the phone width; the editable line scrolls locally to retain 44px touch targets. Both tools use native form controls and live status explanations. Shapes, symbols and text convey results as well as colour.

## Acquisition and SEO

- The new article appears in Discover and the Nonograms guide through the existing catalogue. The existing Sudoku/Word Search comparison adds a relevant alternative-learning link. The Mahjong guide retains its existing link to the improved answer.
- Both resources use the established game and installation-help calls to action. Readers can learn something useful, try the relevant free game and then add the site to their device. No forced install prompt or email gate was added.
- The existing pipeline supplies unique titles/descriptions, server-rendered teaching content, canonical URLs, Article/breadcrumb data, internal links, aliases, sitemap/robots and offline resources. The local sitemap has 49 indexable URLs: Home, ten games and 38 editorial pages.
- One Nonogram URL covers overlap plus line experimentation. There are no near-duplicate pages for individual clues, dimensions or keyword variants, invented update dates, new analytics or health claims.
- Homepage, game layouts, game engines/saves, navigation and shared styles were not changed by this scope. New CSS selectors are confined to the lesson classes inside `.zp-editorial`. Separate Discover/Settings/Journal/star work in the shared workspace is preserved and is not part of this implementation's claimed changes.

## Selection rationale and next work

The existing articles already cover FreeCell move capacity, Sudoku notes/pointing pairs, printable puzzles, blocked Mahjong tiles, browser saves and installation. Repeating those queries with additional thin pages would offer little new value. Nonograms has a game and general guide but lacked a specific worked deduction resource; the existing blocked-tile explanation benefited from a concrete interactive demonstration.

Public result checks for Nonogram overlap and blocked Mahjong tiles confirmed recognisable learning questions, not search-volume or ranking forecasts. The distinguishing value here is an original explanation the reader can test against the site's actual rules.

After publication, use the verified Search Console property to check eligibility and then observe actual queries, impressions and clicks over a useful period, such as 28 days. Improve the existing pages around real questions before commissioning another batch. Review the game/installation journey alongside search performance: installation-help visits alone do not prove completed installs. The printable Sudoku and Word Search packs remain useful shareable resources with their own printed return addresses. Outreach and analytics changes would be separate work; none was performed here.

Research supporting this approach:

- [Google Search Central: helpful, reliable, people-first content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content): original value, accurate answers and a satisfying visitor experience.
- [Nonograms.org: instructions](https://www.nonograms.org/instructions) and [solving methods](https://www.nonograms.org/methods): overlap and separating-gap rules were cross-checked. Copy, examples and diagrams here are original; no external artwork was reproduced.
- Game-specific behavior was checked directly against `src/games/nonograms/model.ts` and `src/games/mahjong/model/engine.ts`.

## Verification and release boundary

Evidence is in [organic-logic-practice-20261217](evidence/organic-logic-practice-20261217/).

- 37 focused unit cases pass, including all five-square clue shapes, overlap, contradictory marks and every Mahjong blocker combination.
- Final production build/typecheck and relevant lint pass. The first build encountered an incomplete stylesheet import from the separate in-progress Discover work; once that file existed, the final build passed without changing that work.
- 61-document SEO verification passes: final HTML, metadata/schema, canonicals, aliases, indexing boundaries, sitemap, offline revisions and existing lazy assets.
- New browser acceptance passes 12 layouts at 320/390/1440 and normal/2× text; dark/high-contrast, keyboard toggles, custom clues, errors/reset, real game/install navigation and inbound links. Both resources reopen and interact offline, with exact game-save/record preservation, no browser errors and no checkout calls.
- Two actual phone screenshots were inspected. Existing editorial acceptance passed the selected five routes (Discover, both game guides and both resources), including 29 layouts, language, links, lesson/game/Back navigation and offline reopening. All eight permanent Solitaire design groups passed sequentially; no extra captures were taken.

This implementation is local, not published. A fresh read-only check found 48 live sitemap URLs, HTTP 404 for the new Nonogram URL and the previous Mahjong page without the new practice tool. No Git push, deployment, Search Console write, backend, payment or analytics change was made. Publication, Google indexing and traffic/install outcomes remain separate. Preserve the existing owner's broader release/device gates.
