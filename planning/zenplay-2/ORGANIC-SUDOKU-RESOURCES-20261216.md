# Sudoku search resources — 16 December 2026

The owner requested further organic-search opportunities with relevant information, play/installation paths and the current site layout preserved. This batch adds two complementary Sudoku resources through the existing Discover article system.

## Search opportunities

| Resource | Search intent | Useful result |
| --- | --- | --- |
| `/discover/printable-sudoku-large-print/` | Free printable Sudoku with answers; large-print Easy/Medium Sudoku | Two fixed 9 × 9 puzzles, complete answer keys, 26-point digits, four-page A4/US Letter print pack |
| `/discover/sudoku-pointing-pairs/` | Sudoku pointing pairs; locked candidates; what to try after basic notes | A complete worked board with highlighted source candidates, a reveal/reset action and a justified candidate elimination |

Public searches confirmed these distinct types of result. No search volumes, rankings or conversion forecasts are claimed. The print resource provides something usable and shareable before inviting a visitor into the game. The technique lesson extends the existing notes article with one specific next deduction.

## Original teaching and checked puzzle data

The print editions are fixed snapshots of Easy and Medium puzzles from the first-party game catalogue. Both have one solution, preserve every clue and keep the same answers on later visits. They are independent of player saves and private book manuscripts. Difficulty labels follow the app's catalogue rather than a universal rating. The article explains that opening browser play does not import paper entries or guarantee the same selected board.

Each puzzle has its own page followed by its solution. Screen answer controls preserve a clean solving view; native printing includes both keys regardless of screen state. Grids have strong box borders, 26-point digits, pencil space and black text/lines on white paper. All four pages include the direct Sudoku address, installation-help address and page/edition labels. No email/account gate or export service is involved.

The pointing lesson uses a fixed complete board with exactly one solution. All locally possible 2s in the top-middle box occupy row 2, columns 5 and 6. This removes the 2 notes at row 2, columns 1 and 3 outside that box. The outlined cells remain candidates; neither is incorrectly declared solved. The diagram shows notes for one digit only, which is stated visibly and accessibly.

The lesson's keyboard-accessible reveal/reset action changes only the teaching illustration and announced explanation. It does not read or modify any saved game, preference, account, URL or analytics state. Unit checks enumerate the box candidates and verify that putting 2 in either eliminated square leaves zero solutions. The article also distinguishes pointing from naked pairs and the reverse box-line/claiming rule.

## Layout, SEO and acquisition

- Homepage, navigation, game screens, engines, saves and shared styles are unchanged by this batch. Two cards append to the existing Discover question grid; preceding cards retain their relative order.
- New styles select only the new `.zp-sudoku-resource-grid`, `.zp-sudoku-sheet-*`, `.zp-sudoku-sheets`, `.zp-pointing-lesson` and related editorial classes. Print isolation requires the new Sudoku print pack. The existing Word Search and Solitaire references retain their print formats.
- Both pages receive the established initial HTML, unique title/description, canonical, social tags, English/default alternates, Article/breadcrumb data, route aliases, sitemap and offline precache. All four print grids and the worked lesson are present before JavaScript runs.
- The Sudoku guide automatically links to both pages. The existing notes guide links contextually to both; the Word Search printable links to the Sudoku pack; the two new resources link to each other and relevant learning guides.
- Established Play Sudoku and Install/offline actions lead to the actual game and help. Printed addresses give paper readers a route back. Browser installation remains the app-download route; no app-store package or executable is implied.
- Local indexable coverage is now 48 URLs: Home, ten games and 37 editorial routes. Utilities and private pages retain their indexing policy.

## Verification

Evidence is isolated in `evidence/organic-sudoku-resources-20261216/`, preserving historical evidence.

- Twelve focused tests pass: print uniqueness/clue consistency, the complete pointing deduction, existing Sudoku rules and SEO discovery/indexing boundaries.
- Production TypeScript/SSR/client/PWA build, relevant ESLint, 60-document generated SEO/HTTP/canonical/schema/sitemap/precache verification and diff checks pass.
- `node --experimental-strip-types scripts/verify-sudoku-resources.mjs` passes. It checks 12 layouts at 320/390/1440 with normal/enlarged text; all 324 print-grid cells against the puzzle/solution data; keyboard reveal/reset; answer and native-print controls; four-page A4 and Letter exports; preserved four-page Word Search and one-page Solitaire formats; inbound links; actual Sudoku/installation navigation; offline reopening and both interactions; no runtime errors.
- All eight permanent Solitaire design groups pass with additional captures disabled.
- The existing editorial suite passes for five selected routes: Discover, the Sudoku guide, notes guide and the two new pages. Its 29 layouts, metadata/language/link checks, lesson/game/Back navigation and offline reopening pass. The complete 37-route editorial suite was not rerun.
- One actual phone browser view and all four rasterised A4 pages were inspected using the PDF skill. Digits, box borders, complete solutions and page footers are legible with no clipping. The review pack is `output/pdf/zenplay-sudoku-printables/sudoku-pack-a4.pdf`; Letter verification stays in the evidence folder.

The existing acquisition fixtures recognise the appended 23-question list. Unchanged historical chooser/calculator behaviour was not broadened into another full-site test cycle.

## Release and measurement

The owner subsequently requested publication. Both resources and their SEO/link updates are now live as deployment `c6f7330a`, with 48 sitemap URLs. [Publication, live acceptance and recovery](SUDOKU-SEO-PUBLISHED-20261216.md) record the isolated production-source build, 56 matching live responses, phone rendering, four-page printing, lesson controls, play/install navigation and offline interaction. No analytics, paid service, provider configuration, outreach, Git operation or payment change was made. Search Console indexing and current owner/device/broader release gates remain separate.

Use the already verified Search Console property to assess these exact live URLs. Keep successful sitemap submission, live eligibility, actual indexing and installation outcomes distinct. With sufficient data, compare page/query impressions and clicks over roughly 28-day periods; improve the existing answer when several queries express the same question instead of creating equivalent pages.

## Research

- [Google Search Central: useful original content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) supports resources that fulfil the reader's purpose and provide additional value.
- [SudokuWiki: intersection removal](https://www.sudokuwiki.org/Intersection_Removal) cross-checks the pointing/claiming rule. Copy, board selection, visual treatment and explanation here are first-party; no external diagram is reproduced.
- Public searches for printable large-print Sudoku with answers and pointing-pair explanations informed the intent choices. The printable grids and rule examples were verified against the repository's Sudoku rules/solver rather than relying on competitor claims.
