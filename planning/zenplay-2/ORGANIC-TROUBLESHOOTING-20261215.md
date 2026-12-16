# Search questions and visual references — 15 December 2026

**Publication update — 15 December, 20:57 UTC:** the owner approved publication and these updates are now live. See [verified release and scope](SEO-PUBLISHED-20261215.md). The implementation-stage status below is historical.

The owner requested useful organic-search pages that can lead to games and installations while preserving the current site layout. This batch adds two distinct answers and improves an existing resource. It builds on the existing rules, offline, install, comparison and save guides rather than producing another generic introduction to each game.

## Search intent and implementation

| Resource | Question answered | Useful next action |
| --- | --- | --- |
| `/discover/sudoku-mistakes-no-duplicates/` — new | Why does a Sudoku app mark a number wrong even though nothing repeats? | Understand candidates versus proven entries, inspect Mistakes/Undo/Notes, then try Sudoku |
| `/discover/similar-country-flags/` — new | How do I distinguish Ireland/Ivory Coast, Poland/Indonesia and Chad/Romania? | Compare six labelled local flag illustrations, then practise in Flags Quiz |
| `/discover/fifteen-puzzle-last-two-tiles/` — existing | Is this 15-puzzle arrangement impossible, or am I just stuck? | Inspect an illustrated solvability checker, then practise on a solvable Fifteen board |

Public search results showed the Sudoku no-repeat question, confusing flag comparisons and 15-puzzle impossibility questions. These are observations of relevant questions, not measured keyword volumes or forecasts of traffic. The existing Fifteen URL already owns the last-two-tiles question, so its checker stays there instead of creating a competing page.

The Sudoku explanation was checked against the actual mistake display in `SudokuScreen.tsx`: optional feedback detects conflicts and differences from the stored solution. The flags article uses the same local SVGs as the game, preserves their proportions, describes the pole-side reading convention, and acknowledges the limitations of distinguishing Chad/Romania by shade. It does not suggest that the current quiz supports a custom six-country selection.

The 4 × 4 checker validates a complete permutation of 1–15 and one zero before calling the existing engine's solvability function. It shows the board, inversion count, gap row and odd/even result. It has impossible and three-move examples, keyboard-editable input and an announced result. It checks existence of a solution, not moves or difficulty. It reads no player save, performs no network request and stores no input. The goal is explicitly the standard bottom-right gap; other sizes/goals are outside its scope.

## Layout and discovery

Homepage, shared navigation, game composition and existing shared styles are untouched by this batch. Two cards append to the existing Discover question grid; the preceding twenty-one reading/search resources retain their relative order. The new component styles select only `.zp-editorial .zp-fifteen-check*` and `.zp-editorial .zp-flag-comparison*`. Existing article headings and frames are retained.

Each new article receives the existing server-rendered HTML, unique title/description, self canonical, social metadata, English/default alternates, Article and breadcrumb structured data, sitemap entry, URL aliases and offline caching. There are now 43 indexable URLs locally: Home, nine games and 33 editorial routes. Utility and private pages keep their current indexing policy. Discover's stale eight-game description is corrected to nine.

Discover and the relevant game guides link to both new answers in initial HTML. The existing Sudoku notes and learning-flags articles link to their new, narrower companions. Each resource retains the established game and installation actions. Browser installation is the download route; the copy does not imply an executable or an app-store listing.

This follows Google's [helpful-content guidance](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) and [crawlable-link guidance](https://developers.google.com/search/docs/crawling-indexing/links-crawlable): answer the actual question with original useful examples, make related destinations accessible through real links, and avoid multiplying equivalent pages. No FAQ rich-result claim, invented review/rating, keyword stuffing, paid listing or tracking service is added.

## Verification

Evidence is isolated under `evidence/organic-troubleshooting-20261215/`. Existing evidence is retained.

- All 442 unit tests, including strict checker validation and the worked legal finish: pass.
- Production build (including project TypeScript compilation), relevant ESLint and generated SEO/HTTP/canonical/schema/sitemap/offline-manifest checks: pass.
- `node scripts/verify-search-troubleshooting.mjs`: pass. Checks all twenty search links; three resource pages; 320/390/1440 widths with enlarged text; initial-HTML answers; actual game and install navigation; guide links; native checker typing, validation and example buttons; all six flag images and all three articles offline; checker interaction offline; no runtime errors.
- Two browser captures inspected: phone flag comparisons and desktop checker. No additional capture matrix was added.
- Permanent Solitaire regression: all eight groups pass on the sequential run, with zero additional captures. Initial simultaneous runs failed during CDP `Page.enable`, before page assertions; original logs are retained.
- Existing ZP10 33-route editorial suite: unverified for this batch. Its sequential retry timed out during CDP `Page.navigate`; no full editorial-suite pass is claimed. The focused three-resource browser/offline checks passed separately. Further repeated runs were stopped to keep verification proportionate.

Reproduce the focused browser check after `npm run build` with `node scripts/verify-search-troubleshooting.mjs`. Its default output is this milestone's evidence directory. Existing full editorial and Solitaire commands remain `npm run test:zp10` and `npm run test:solitaire-design`; use their evidence-directory environment variables to preserve historical captures.

## Publication and next traffic decisions

A read-only production check returned 39 sitemap entries, a crawlable robots file and a valid Discover canonical. Both new article URLs returned 404, as expected before publication. The local sitemap has 43 entries, including the prior local save/comparison additions. This is a release difference, not evidence that Google has indexed or rejected any URL. The snapshot is `live-readonly.json`; provider configuration was not changed.

After the separately reviewed release, check the production sitemap, the changed documents and their canonical/robots responses. Submit the sitemap in the existing Search Console property if needed and inspect representative URLs. A sitemap entry requests discovery; it does not establish indexing or a ranking.

Use actual Search Console page/query results before adding another large batch. Compare roughly 28-day periods once data is sufficient: which questions receive impressions, which titles earn clicks, and whether visitors can reach the matching game and installation help. Improve an existing answer when several queries express the same question; add a page only for a distinct missing need. Low impressions, low click-through and poor installation completion are different problems.

The flags comparison and puzzle checker are relevant resources to share when someone actually asks those questions. They provide a reason for an organic link beyond a promotion. No community post, outreach message, search-account change, analytics configuration, commit, push or publication is performed here. Existing game/device and release approval gates remain in force.

## Research checked this turn

- [Google Search Central: useful original content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) and [real, descriptive links](https://developers.google.com/search/docs/crawling-indexing/links-crawlable).
- [15 puzzle: solvability](https://en.wikipedia.org/wiki/15_puzzle), compared with `isFifteenSolvable` and the existing legal-move engine. Checker tests independently validate the three-move finish and gap-row changes.
- [Ivory Coast flag](https://en.wikipedia.org/wiki/Flag_of_Ivory_Coast), [Poland flag](https://en.wikipedia.org/wiki/Flag_of_Poland), [Indonesia flag](https://en.wikipedia.org/wiki/Flag_of_Indonesia), and the [2025 World Factbook flag archive](https://thefactbook.org/fields/flag). The archive is identified as dated, not presented as a current CIA service.
- Public Sudoku results confirm that the no-duplicate mistake question is asked. The explanation and original examples are based on the rules and this app's implementation; no competitor copy or claims about their product are reproduced.
