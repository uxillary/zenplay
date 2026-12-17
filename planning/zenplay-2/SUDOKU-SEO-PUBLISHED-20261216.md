# Sudoku resources published — 16 December 2026

The owner explicitly requested publication of the new Sudoku pages and SEO updates. Publication completed at 14:34 UTC/London; subsequent production HTTP and browser acceptance passed.

- [Free printable Sudoku with answers](https://playadfree.games/discover/printable-sudoku-large-print/): fixed Easy/Medium grids, separate answers, four-page A4/Letter pack and play/install links.
- [Sudoku pointing pairs](https://playadfree.games/discover/sudoku-pointing-pairs/): complete worked example, candidate elimination, keyboard reveal/reset and related learning links.
- [Sitemap](https://playadfree.games/sitemap.xml): 48 indexable URLs, including both resources.

## Release scope

Production deployment: `c6f7330a-6211-41fb-ba3f-c1d4121da300`.
Previous deployment / rollback target: `5c58ee03-2fb9-4b54-803b-27e98e271986`.
Base source: clean GitHub deployment `ec03c0b83c8761cd4e9626c1210f3589bcf275b1`.
Frozen candidate: `d6f4547fded27b024c3d33016b73d8659885ee32ff13c4e60a1637d0ecdd8cd3`.

The isolated release overlays the explicit Sudoku editorial files, related links and matching SEO/test fixtures on the current production source. Newer uncommitted cabinet, Journal, Settings and star work is excluded. The production homepage body remains identical; game/shared source, existing public pages and hosted service configuration are preserved. No Git commit/push, backend, payment or analytics change was made.

The live-source reconstruction reproduced the homepage, Sudoku, Nonograms and star-terms HTML exactly. A full tracked checkout was needed for identical Tailwind input. Windows archive line endings in the HTML template/public text were normalised to the Linux production form. Workbox emitted identical module bytes under a different platform-dependent filename and a differently ordered precache list; every URL/revision and the worker behavior matched production. These differences were resolved before creating the candidate.

## Acceptance

- Production-configured typecheck/SSR/client build, relevant lint, 12 focused unit tests and 60-document SEO checks passed.
- Candidate browser checks passed 12 layouts, exact puzzle/solution data, keyboard lesson/answer/native-print controls, A4 and Letter four-page outputs, existing Word Search/Solitaire print references, discovery links, Sudoku/install navigation and offline reopening.
- All eight permanent Solitaire design groups passed, run sequentially. The previously accepted five-route editorial suite is retained in the implementation evidence; it was not unnecessarily repeated.
- All 56 selected live responses match the frozen artifacts. Public canonicals and index/follow tags are correct; private-page noindex headers and analytics-off state remain correct.
- Live phone checks passed both resources, lesson reveal/reset, answer toggling, four-page A4 export, Sudoku/install navigation and fresh offline reopening/interactions. Zero browser errors or checkout requests. One live phone capture inspected; the candidate lesson capture was also inspected.

Evidence: [publication folder](evidence/sudoku-seo-published-20261216/), particularly `candidate.json`, `qualification.json`, `published.json`, `public-artifacts.json` and `live-browser.json`.
Exact source overlays, artifact hashes and public build flags: [source recovery](../../scripts/backup/recovery/deployed-sudoku-seo-20261216.json). Rebuild from the base commit with production public variables and Linux line endings/full tracked Tailwind input; do not deploy the unrelated dirty working tree.

The saved Cloudflare OAuth session had expired. Automatic approval review rejected Wrangler's broad default scope request; sign-in was completed with only the pre-existing User Read/Background Access and Pages Write scopes. No broad permission grant was made.

The sitemap URL was already successfully submitted to Search Console. This release updates that same sitemap; no additional Search Console action was taken. Live HTTP eligibility and successful publication do not establish Google indexing or traffic/download outcomes. Owner physical-device and broader roadmap gates remain separate.
