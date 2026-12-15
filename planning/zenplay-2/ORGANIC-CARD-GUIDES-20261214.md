# Card-game search opportunities — 14 December 2026

Three additional, distinct search-entry articles build on the first two SEO batches. The new local FreeCell game makes a specific rules explanation and comparison useful; Pairs benefits from a practical Memory/Concentration strategy page. This batch changes no homepage, navigation, game engine, card appearance or gameplay layout. New calculator styles apply only inside the editorial page.

## Search intent and implementation

| URL under `/discover/` | Question answered | Practical next action |
| --- | --- | --- |
| `freecell-moving-stacks/` | How many cards can move, why an empty destination changes the answer, and why a run can still be refused | Try the interactive space calculation; open FreeCell or its guide |
| `freecell-vs-solitaire/` | What differs between FreeCell and Klondike, and which kind of planning the visitor may enjoy | Compare and open either game |
| `pairs-memory-game-strategy/` | How to remember positions and use a first reveal in Pairs, Memory or Concentration | Try a small Pairs board; read the control guide |

These topics were selected from public search results and actual product capabilities. No search-volume, ranking-difficulty or conversion estimates were obtained. The comparison does not publish solver win-rate claims, and the Pairs advice makes no medical or memory-improvement promises. General rules remain in the existing game guides, avoiding separate near-duplicate pages for every keyword variation.

- Original copy lives in `src/editorial/cardGameArticles.ts`; the prior eleven search articles and their card order are preserved. The current catalogue has fourteen targeted search articles alongside the original reading and game guides.
- The calculator works inside an article and uses no saved-game, account, network or analytics data. Its initial six-card answer is rendered in HTML before JavaScript; native labelled selects update the example, an announced output explains the result and Reset restores the starting example.
- The space calculation follows the actual FreeCell implementation. It excludes an empty destination from temporary storage and caps a descending run at thirteen cards. Parameter validation and tests compare every selectable space combination against the existing game engine.
- New CSS is isolated to `.zp-editorial .zp-capacity-*`; it draws teaching spaces rather than modifying approved playing cards. Controls have native labels and a minimum 44px height, and free versus occupied spaces differ by text and border style.
- Relevant guides link to articles for both their primary game and their illustrated comparison choices. The FreeCell/Klondike comparison is therefore linked from both game guides. All new articles offer direct play and installation help.
- Pairs game/guide metadata now includes the familiar Memory and Concentration names. The visible game name and heading remain Pairs.
- The existing renderer supplies unique metadata, canonical URL, social tags, Article/breadcrumb structured data and English alternates. Static HTML, aliases/301 redirects, sitemap and offline precache include the three routes. With the current nine-game catalogue, the sitemap contains 37 public URLs. Private utility/dated records and previews retain their noindex policy.

## Validation

Fresh evidence is stored under `evidence/organic-card-guides-20261214/`. The current shared nine-game workspace built successfully before this batch. Final checks pass: all 432 unit tests, build/typecheck, full lint plus focused lint after the final edge-case adjustment, generated SEO, the existing 27-route editorial browser/offline suite (139 responsive/enlarged-text layouts), acquisition paths and calculator interactions, and all eight permanent Solitaire design groups. The acquisition runner checks all fourteen search links with the prior order preserved and tests the new calculator at phone/desktop widths with enlarged text. Two final captures were inspected: phone calculator and desktop comparison. Logs, `verification.json` and a SHA-256 source manifest retain the evidence.

The initial HTML parity test exposed `useId` values differing between the renderer's two entry trees. The single calculator now uses stable, unique page-level label IDs and the full parity check passes. The existing editorial runner also still expected eight home game cards; it now uses the independent acceptance catalogue's nine-game count. Those failures were corrected before final qualification; no renderer, gameplay or accepted layout was changed to bypass a check.

This batch does not use the preceding eight-game frozen review artifact. Its checks run against the current shared workspace; unrelated branding, profile, FreeCell and weekly-journey work remains owned by its existing milestones. Final evidence must be read with that scope and timestamp.

## Further organic distribution work

The original calculator/explanation gives the owner a concrete page to reference when answering a real rules question. Use the exact helpful page rather than always sending visitors to the homepage. The following local drafts are prepared for review; nothing has been posted, emailed or submitted, and each venue's promotion rules must be checked before any authorised use.

**FreeCell rules discussion draft:** “An empty column isn't always extra storage. With two free cells and one empty column, a run can carry six cards onto another column's card, but only three into the empty column itself. I added a small example you can change here: https://playadfree.games/discover/freecell-moving-stacks/ . It explains the space rule separately from the rank/colour checks.”

**Choosing a card game draft:** “If you like Klondike but want to see every card before planning, FreeCell is worth trying. The stock disappears, four free cells become temporary storage, and any card can start an empty column. Here's a concise comparison with both games available to try: https://playadfree.games/discover/freecell-vs-solitaire/ .”

**Pairs learning draft:** “A useful Pairs habit is remembering a picture together with its place: ‘star, bottom left’ gives your next matching star a destination. Start with a small board and use the first reveal to choose the second. I wrote a short practical guide with a free six-pair board to try: https://playadfree.games/discover/pairs-memory-game-strategy/ .”

These drafts reference future URLs and must not be used until the corresponding pages are actually published and verified. A short owner-recorded demonstration of the calculator's six-to-three change could accompany the rules explanation. No paid links, irrelevant directory submissions or outreach automation is included.

## Publication and measurement boundary

All three SEO batches remain local unless a separate publication record says otherwise. This instruction implements the pages; it does not close the roadmap's explicit release gates or authorise unrelated local features to be deployed. Any later approved candidate must preserve the latest production account, live-star, privacy and analytics-off configuration.

The two FreeCell articles depend on the local FreeCell game and guide, whose owner/device publication boundary is recorded in `FREECELL-20261214.md`. Publish them with an explicitly approved FreeCell release, or hold them until that game is public. Do not deploy articles whose main play links are absent from the approved production candidate. The Pairs article has no new-game dependency.

The next traffic milestone is the approved publication of the reviewed content, followed by live HTTP/canonical/robots readback and Search Console sitemap/URL inspection. Public browsing of the domain was unavailable from this execution environment; no downtime or indexing conclusion follows from that failure. Search Console was not accessed. Metadata and a sitemap do not establish indexing, traffic or installations.

Once pages collect impressions, use roughly 28-day comparisons of queries, clicks and CTR for each topic. Improve an answer or title in response to actual queries. Search Console measures search discovery; completed game launches and browser installs need separately approved aggregate attribution. No tracking is enabled here.

## Research

Public searches checked 14 December 2026: FreeCell stack-movement limits, FreeCell/Klondike comparisons and Concentration strategy. The copy is original and the calculator is validated against ZenPlay's source rules, rather than competitor-specific variants.

- [Google: helpful, reliable content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) — useful original explanations for the actual audience.
- [FreeCell movement-rule context](https://freecell.com/guides/freecell-moving-multiple-cards) — comparison with the commonly described temporary-space convention. ZenPlay's own implementation governs the calculator.
- [Concentration game context](https://en.wikipedia.org/wiki/Concentration_%28card_game%29) — terminology and distinction from multiplayer variations.

No publication, Git operation, hosted mutation, provider change or commercial activation is included.
