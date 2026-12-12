# First complete manuscript - 156-page review

12 December 2026. The owner's request to continue advances the checked 100-puzzle content batch to a complete local interior and matching cover. This step does not upload to KDP, change an account, order a proof or publish anything. The earlier concept, eight-page sample, 160-page cover study and puzzle-only review remain preserved.

## Review files

- [Browse the complete book](../../output/pdf/zenplay-sudoku-book-01/review.html)
- [Complete interior PDF](../../output/pdf/zenplay-sudoku-book-01/zenplay-sudoku-interior-156p-REVIEW.pdf)
- [Matching full-wrap cover PDF](../../output/pdf/zenplay-sudoku-book-01/zenplay-sudoku-cover-DRAFT-156p.pdf)
- [PDF preflight](../../output/pdf/zenplay-sudoku-book-01/preflight.json)
- [Printed-grid and reference validation](../../output/pdf/zenplay-sudoku-book-01/printed-content-validation.json)

These are complete **review files**, rather than an Amazon-approved publication pack. Author/rights-holder and ISBN details remain unconfirmed; no identifiers or legal attribution have been invented. A short imprint/rights/ISBN block can fit in the unused lower part of the existing title page once confirmed, without adding a page. Any later pagination change still requires recalculating references and cover dimensions.

## Page plan

| Pages | Contents |
| --- | --- |
| 1 | Title |
| 2 | Welcome and rules |
| 3 | Finding the next number and using pencil notes |
| 4 | Difficulty sections and contents |
| 5-44 | 40 Easy puzzles, numbers 001-040 |
| 45-84 | 40 Medium puzzles, numbers 041-080 |
| 85-104 | 20 Challenging puzzles, numbers 081-100 |
| 105-154 | All 100 solutions, two per page |
| 155 | Invitation to the free site, with printed address and QR |
| 156 | A ruled page for notes |

The original 160 pages were a budget, not a requirement. Four useful opening pages and two closing pages bring the actual count to 156 without padding. Every puzzle has the page number of its solution; each solution points back to its puzzle page. Section starts and folios use physical manuscript page numbers, excluding the cover.

## Print format and cover

The interior retains 8.5 x 11-inch single pages, black ink on white paper, no bleed, 1-inch inside and 0.75-inch other margins. Reading text and folios are at least 16 pt, puzzle digits 30 pt and solution digits 18 pt. Thin grid rules are 0.75 pt, box boundaries 1.6 pt. Type is embedded and artwork stays vector; the PNGs are review renders, never print sources.

The new cover uses the actual 156-page white-paper spine: **0.351312 inches**. Full dimensions including 0.125-inch outer bleed are **17.601312 x 11.25 inches**. The CMYK full wrap reserves the barcode area and its front-cover grid now matches puzzle 001 in this manuscript. The 160-page cover remains a historical sample, not the current cover. Geometry follows [KDP's cover formula](https://kdp.amazon.com/en_US/help/topic/G201953020); the exact downloadable KDP template still needs comparison before upload.

## Checks completed

- All 156 pages passed local PDF preflight: page dimensions, mirrored margins, font and line sizes, embedded type, grayscale interior/CMYK cover, vector content, no encryption, annotations or transparency state.
- A separate reader reconstructed all **100 printed givens grids and 100 printed solution grids from the exported PDF glyph positions**, then compared them against the independently validated content batch. All match.
- All 200 puzzle/solution cross-references, all 156 folios and the four contents-page section starts match. The cover's page count, first puzzle grid and empty barcode space also pass.
- All 156 pages were rendered, inspected on seven contact sheets, and representative full-size pages and the cover were reviewed. Structural checks cover every page; no physical print inspection is claimed.
- A real Edge browser loaded the page review, selected opening/puzzle/solution/closing views and verified the two PDF links. The 390px review reflows to one column without horizontal overflow. One new browser capture is preserved.
- The required permanent Solitaire regression passed all eight checks on one retry. The first attempt timed out in the browser connection's `Runtime.evaluate`; its failure note and the retry log/results are preserved. No application code was changed to make the suite pass.

Evidence is in `planning/zenplay-2/evidence/book-interior-20261212/`. The book data source remains the validated batch with SHA-256 `37a2f5f201fa5b1991628a51de2cd1038fe5a25baf0460506c656516c2c849ce`.

The public Sudoku destination could not be resolved from this environment during a fresh read-only HEAD request. This does not establish that the site is down; live availability remains unverified here. Check the actual destination and scan the printed QR before proof acceptance. The QR contains `https://playadfree.games/games/sudoku/`.

## Rebuild

Run with the bundled Python runtime, then Node:

```powershell
python books/sudoku-pilot/build_kdp_sample.py --full-book
python books/sudoku-pilot/verify_printed_book.py
node books/sudoku-pilot/verify_book_review.mjs
```

On this machine `python` on PATH is an unconfigured pyenv shim; use the Python executable returned by the Codex workspace-dependencies tool. The default builder invocation without `--full-book` still reproduces the historical eight-page sample and 160-page cover in its separate output folder.

## Next step

Review the complete interior and cover, then confirm the author/rights-holder and ISBN route and add the final publication details. Recheck the actual cover template and use KDP Print Previewer with the complete pair. A physical proof must still establish paper readability, binding comfort, grid weight, colour and QR scanning before any publication decision. Difficulty grades remain internal technique grades; human playing feedback has not been fabricated.
