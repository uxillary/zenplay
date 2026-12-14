# ZenPlay Large-Print Sudoku - first concept

**Listing:** the researched description and all seven keyword candidates are saved in the unpublished KDP draft. KDP confirmed the save, and the values persisted after reopening the page on 14 December 2026. [Saved-state evidence](../../planning/zenplay-2/evidence/book-listing-research-20261214/remote-state.json). The keywords are research-based experiments, not measured sales winners.

**Pricing:** [worldwide territories and prices](KDP-PRICING-20261214.md) are saved in KDP: GBP 8.99 as the UK base, with converted prices across all 13 other marketplaces. The book remains unpublished.

**Current cover:** [version 03](COVER-REVISION-03.md) is uploaded, visually checked and approved in Amazon Print Previewer. KDP confirmed the unpublished draft save and displays GBP 2.72 printing cost for 156 pages. A physical proof remains pending.

**14 December:** [A J Charles is confirmed and saved](AUTHOR-CONFIRMED-20261214.md); the [current manuscript and cover](../../output/pdf/zenplay-sudoku-book-02/review.html) now use that name, and the title page states Independently published. The requested *Get Optimized* author change is blocked by KDP's locked published-author field; a support-request draft is prepared.

**KDP draft:** both author-confirmed version 02 PDFs [uploaded successfully](KDP-UPLOAD-20261214.md). Free ISBN **9798152296204** is assigned with imprint **Independently published**. Print Previewer is blocked pending the owner's manual AI-disclosure completion. Nothing is published.

**Latest:** [the complete 156-page manuscript and matching cover](MANUSCRIPT-01.md) are now built for review. The three-puzzle concept and KDP sample below remain historical evidence.

**Content foundation:** [the 100-puzzle content review](PUZZLE-BATCH-01.md) records the 40 Easy / 40 Medium / 20 Challenging set and independent solution/logic checks used in the complete manuscript.

**KDP follow-up:** see [the production sheet](KDP-PRODUCTION.md) for current print settings, the revised separate interior sample and provisional full-wrap cover. The original concept below is historical design evidence.

12 December 2026. Local design study, authorised by the owner's request to continue with a cover, three sample spreads and provisional costing. No site source, shared CSS, deployed page or payment configuration is changed.

## Review

- [Visual review](../../output/pdf/zenplay-sudoku-concept/review.html)
- [Printable seven-page concept](../../output/pdf/zenplay-sudoku-concept/zenplay-sudoku-concept.pdf)
- [Overview image](../../output/pdf/zenplay-sudoku-concept/concept-board.png)

The cover describes the proposed complete edition, not the three-puzzle sample. The PDF contains the front cover and three paired spreads: welcome/puzzle 01, puzzles 02/03, and solutions/free-site invitation. It is a design review, not a KDP upload file. The full-wrap cover, spine and bleed must use the final printer template after the manuscript page count is fixed.

## Proposed product

ZenPlay Large-Print Sudoku. Subtitle: *A little time, just for you.*

8.5 x 11 inches, black ink on white paper, colour matte paperback cover. Proposed 160 interior pages: 8 opening pages, 100 puzzle pages, 50 solution pages (two solutions per page), and 2 closing pages. Front matter should be useful and concise; this page budget can shrink after layout. Initial price hypothesis: GBP 8.99, pending competitor comparison and a physical proof.

Reuse the existing brand's Georgia/Arial, forest green `#274e3c`, warm cream `#f4efe4` and muted gold `#92703c`. All cover shapes and grids are constructed as vectors. No external artwork was added. The sample has 30 pt puzzle digits, 18 pt solution digits and 16 pt reading text. Folios and nonessential cover collection text are smaller. The final large-print description must reflect the finished interior.

The original sample grids use recorded random seeds, generated Sudoku solutions and clue removal accepted only when exhaustive search finds one solution. All three have separate clue patterns and solution grids. Samples use 46/38/30 clues; these counts are **not** validated difficulty ratings. Reader-facing sample headings describe pacing rather than claiming a rating. Full production needs a more diverse generation method, technique-based grading, duplicate/equivalence screening, and independent validation of all 100 puzzles; the current generator is a concept tool, not a finished commercial catalogue generator.

The free-site invitation uses the project's documented public origin and Sudoku route with a plain domain beside the QR. No new landing page or tracking is introduced. This environment could not resolve the public domain during the read-only check, so live destination availability is unverified here. A physical QR scan, live destination check and printed readability review remain proof-stage checks.

## Checks completed

The seven-page PDF was rendered and visually inspected, with text bounds checked against each page. All three generated puzzles passed a separate validation using the existing application's Sudoku rules and unique-solution counter. The HTML review loaded all seven pages in a real Edge browser; the 390px review reflowed without horizontal overflow. A browser overview and results are preserved in `planning/zenplay-2/evidence/book-concept-20261212/`. No application files were changed. The required permanent `test:solitaire-design` regression passed all eight checks, with fresh results in that folder and additional game captures disabled.

## Provisional UK unit economics

Official KDP pages checked 12 December 2026:

- [Paperback printing cost](https://kdp.amazon.com/en_US/help/topic/G201834340): large trim black ink on white/cream paper, GBP 0.85 fixed + GBP 0.012 per page at this length.
- [Paperback royalties](https://kdp.amazon.com/en_US/help/topic/G201834330): Amazon UK 60% from GBP 7.99 list price; 50% at GBP 7.98 and below.
- [Low-content classification](https://kdp.amazon.com/en_US/help/topic/GGE5T76TWKA85DJM): puzzle books are generally not low-content books.

160 pages: `0.85 + (160 x 0.012) = GBP 2.77` estimated printing cost.

| KDP list price | Rate | Estimated royalty after printing |
| --- | --- | --- |
| GBP 7.99 | 60% | GBP 2.02 |
| GBP 8.99 | 60% | GBP 2.62 |
| GBP 9.99 | 60% | GBP 3.22 |

These are Amazon UK paperback royalties, not net business profit or projected sales. They exclude advertising, proof copies/delivery, design time and any applicable tax treatment. Recheck in KDP's calculator with final specifications and confirm the displayed customer price before publication. At the provisional GBP 8.99 list price, 100 sales would yield approximately GBP 262 in royalties before those other costs; this is arithmetic, not a demand forecast. No paid advertising is proposed for the concept stage.

## Next decision

Review the cover, grid size and tone before generating the complete book. Then prepare the full manuscript, technique grades, full-wrap cover and physical proof. Publication, buying a proof and any advertising remain separate later actions. No release gate in the ZenPlay site roadmap is closed by this book study.

Rebuild with the bundled Python runtime using `books/sudoku-pilot/build_concept.py`; it requires reportlab, pypdf, pdfplumber, Pillow and Poppler. The QR is a vector generated by ReportLab. Run `books/sudoku-pilot/verify-preview.mjs` with Node to check the local review and capture a browser overview.
