# Organic resources and clearer game choices — 14–15 December 2026

This batch adds two useful search entries and improves one existing answer. Its new format is a printable Solitaire reference with a route back to the game. Homepage composition, shared navigation, game layouts, engines and accepted Solitaire card artwork are outside this change.

## What visitors can find

| Page | Search need | Useful result and next action |
| --- | --- | --- |
| `/discover/solitaire-rules-cheat-sheet/` | Printable Solitaire rules, Klondike cheat sheet | Read or print a compact setup/moves/stock reference; follow its direct Solitaire address or the article's play/install links |
| `/discover/mahjong-vs-mahjong-solitaire/` | Mahjong versus Mahjong Solitaire, playing Mahjong alone | Distinguish solo matching from multiplayer variants and Connect/match-three; try the actual solo game ZenPlay offers |
| `/discover/comfortable-play/` — existing URL | Games without dragging, bigger text, contrast and clearer controls | More specific search metadata, step-by-step tap/keyboard guidance and accurate Settings labels; preserve its title, route and editorial frame |

Public searches found existing printable-rule resources, confusion around Mahjong variants, and requests for non-drag/large-print controls. These are intent observations, not measured search volume or ranking forecasts. The original copy describes actual features and does not make health, universal accessibility, guaranteed-win or download-performance claims.

## Implementation and SEO

- New data lives in `src/editorial/resourceArticles.ts`. The preceding fourteen search cards keep their order; the two new cards extend the existing Discover grid. The original hero, nine field guides and first three reading cards remain in place.
- `SolitaireRulesSheet.tsx` and `solitaireQuickRules.ts` provide one original source for the screen and print reference. It uses text and CSS, not artwork collections or the live card renderer.
- Print rules calls the browser's native print dialog; Save as PDF depends on the browser's available option. There is no email gate, export service, public duplicate PDF URL, new printer permission or automatically opened print dialog. The test-generated PDF is evidence only.
- A named A4 page and conditional print selectors remove article/navigation chrome only when this reference is present. Other pages do not acquire the resource print layout. Screen styles select `.zp-editorial .zp-rule-sheet*` only.
- The printed reference includes the canonical Solitaire URL and installation address. A printout remains a useful route back to play. The resource is also part of the ordinary offline article precache; it has no extra PDF endpoint to fetch before printing.
- Existing static rendering supplies readable initial HTML, unique titles/descriptions, self canonicals, social tags, English alternates and Article/breadcrumb data. Sitemap, canonical redirects and offline revisions include the two routes. The current nine-game build has 39 public sitemap URLs and 29 editorial routes. Private utilities and dated player records retain noindex protection.
- Relevant game guides link to the new articles through the existing matching-game logic. The improved comfortable-play page targets its own distinct question instead of adding several similar controls pages. Its on-screen heading and layout remain.
- Settings descriptions were checked against the actual controls: Text size, Game piece size, High contrast, Simple Mode, Show timer and Hide move and time counts. No preferences are changed on behalf of the reader.

## Validation

Evidence is isolated under `evidence/organic-resources-20261214/`; previous batches' evidence is retained. Completed on 15 December: all 435 unit tests, production build/typecheck, relevant lint, generated SEO, acquisition/resource tests, the existing 29-route editorial online/offline suite (149 responsive/enlarged-text layouts) and eight permanent Solitaire design groups pass. Two final screenshots were inspected. `verification.json`, raw logs and source hashes record the qualification.

The resource browser check tests the Print button using an isolated print-function stub, then uses actual headless-browser printing to verify one A4 PDF page at default scale. It retains the 84,815-byte PDF as test evidence and a print-media screenshot. A second screenshot covers the Mahjong comparison on a phone. The same test confirms that an unrelated Sudoku guide keeps its own print layout, and exercises article → Mahjong → Back → installation help. Previous calculator checks remain in the acquisition runner. An initial CDP navigation timeout was followed by a successful separate run; no application changes were needed for that retry.

No new gameplay or persistence tests are added for reversible editorial copy. Existing engine tests remain the source of truth for game rules; browser checks cover the meaningful new print behavior and acquisition paths.

## How the resource can support organic discovery

A useful reference can be bookmarked, printed and linked from a relevant explanation. The printed game address gives it a route back to ZenPlay even after it leaves the site. The Mahjong comparison helps visitors determine whether the offered game matches their intent before they start.

Two local sharing drafts for later owner review:

**Learning Solitaire:** “I put together a compact Klondike rules sheet: setup, legal tableau moves, foundations, empty columns and stock access. The page prints just the reference and includes a free game to try: https://playadfree.games/discover/solitaire-rules-cheat-sheet/ . The stock note describes ZenPlay; other versions may use different redeal rules.”

**Which Mahjong?:** “If a Mahjong app asks you to remove matching pairs from a layout, that's Mahjong Solitaire. It's different from learning a four-player table's draw/discard rules. Here's a short comparison and a solo board to try: https://playadfree.games/discover/mahjong-vs-mahjong-solitaire/ .”

These are unpublished drafts referencing future URLs. Check the destination is public and read the venue's promotion rules before any separately authorised use. No messages, posts, outreach, directory submissions or paid links are sent here.

## Release and measurement

This batch remains local under the roadmap's existing approval gates. It does not authorise publishing unrelated FreeCell, branding, profile, journey or game-polish drafts. Both new pages use games already present in the earlier eight-game baseline, so they do not depend on the local FreeCell expansion; a release candidate must still include its matching editorial renderer/styles and be reviewed against the latest production configuration.

After an explicitly approved release, verify public HTTP responses, canonicals, robots headers and sitemap, then inspect representative URLs in the existing Search Console property. Search Console was not accessed here; no indexing, search traffic, installs or backlinks are established. The existing privacy/analytics choices are unchanged and no conversion tracker is added.

With this batch, sixteen targeted search resources now cover rules, specific problems, controls, offline/install needs and game choices. Publication, URL inspection and query feedback are the next measurable traffic milestone. Use roughly 28-day query/impression/click comparisons once data is available; distinguish search clicks from game launches and completed browser installations.

## Research and sources

Checked 14 December 2026. The reference and article copy are original; ZenPlay's source rules govern the actual game descriptions.

- [Google: helpful, reliable content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) — original resources for a real audience.
- [MDN: printing web content](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Media_queries/Printing) — print media styling and native printing.
- [University of Tokyo: computer Mahjong competition framework](https://www.tanaka.ecc.u-tokyo.ac.jp/wp/wp-content/uploads/2014/04/06120759.pdf) — multiplayer game context; its particular rules are not presented as universal Mahjong rules.
- [Existing FreeCell/other game milestone records](FREECELL-20261214.md) and the permanent Solitaire contract retain their separate acceptance boundaries.

No commit, push, deployment, provider write, commercial activation or analytics change is included.
