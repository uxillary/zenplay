# Complete Word Search manuscript - 14 December 2026

**KDP continuation completed:** the owner authorised final cover checks and upload as an unpublished draft. See [the saved draft, final print files and Amazon Previewer evidence](KDP-DRAFT-01.md). The earlier manuscript/review-stage statements below remain historical context.

The owner accepted the cover and three sample spreads, then authorised the complete 100-puzzle book in the same style with all puzzles and answers checked. This delivers the complete local manuscript and a matching draft full-wrap cover. The historical seven-page concept and approved illustration remain unchanged.

- [Browse all 100 puzzles and answers](../../output/pdf/zenplay-word-search-book-01/review.html)
- [206-page manuscript](../../output/pdf/zenplay-word-search-book-01/zenplay-word-search-interior-206p-REVIEW.pdf)
- [Matching draft cover wrap](../../output/pdf/zenplay-word-search-book-01/zenplay-word-search-cover-206p-DRAFT.pdf)
- [Visual overview](../../output/pdf/zenplay-word-search-book-01/book-overview.png)
- [Detailed printed-content validation](../../output/pdf/zenplay-word-search-book-01/printed-content-validation.json)
- [Word-bank editorial review](../../output/books/zenplay-word-search-batch-01/word-bank-review.txt)

## The complete book

The 8.5 x 11-inch interior has 206 pages: title/copyright/instructions/contents on pages 1-4, 100 puzzles on pages 5-104, an answer introduction on page 105, 100 answers on pages 106-205, and a closing ZenPlay invitation and QR on page 206. Each puzzle and answer has its own page. Keeping the approved 22-point answer letters avoids squeezing answers into the earlier research's provisional 156-page budget.

The same 12 x 12 grid, 24-point puzzle letters, 22-point answer letters, 18-point word lists, 16-point minimum interior text and Georgia/Arial hierarchy are retained. All target words run left-to-right or top-to-bottom. One-inch inside and three-quarter-inch outside live areas are respected, including the folios. The interior uses embedded TrueType fonts, DeviceGray vector text/artwork and no annotations or raster images.

The ten collections cover garden/nature, home, kitchen, birds/animals, coast/countryside, creative afternoons, days out, everyday comforts, seasons and quiet moments. There are 1,200 target entries drawn from 1,055 different words. No word is used in more than four puzzles. Every puzzle has a distinct title, word bank and grid. Word banks are screened for excessive overlap; grids are checked for duplicate rotations and reflections. Compound words omit spaces/hyphens, as explained in the instructions.

The three approved sample grids appear unchanged as puzzles 001, 021 and 041. Their numbers and page references are updated to suit the complete book; their letters, target lists and answer paths match the preserved source data exactly.

## What was checked

`build_batch.py` generates seeded placements and scans every target in all eight directions, rejecting missing words, extra occurrences or forbidden directions. The seven-string accidental-filler screen exempts only a legitimate selected word's intended substring path, such as the ending of PEACOCK. This limited screen supplements editorial review; it is not a claim to detect every possible unintended string.

The separate `verify_book.py` reads the actual exported PDF, without importing the generator or page renderer. It reconstructs all 200 grids by the positions of their printed letters, reads all printed word lists, and independently scans all eight directions. It checks the geometry of every shaded answer outline against the independently found word path, rather than trusting the saved placements or merely checking the JSON.

Completed verification:

- 100 printed puzzles and 100 printed answers reconstructed and matched.
- 28,800 printed grid letters checked.
- All 1,200 printed target entries occur exactly once in their puzzle and only in an allowed direction.
- All 1,200 printed answer outlines match the intended words, with no missing or extra outlines.
- All 200 puzzle/answer cross-references, 206 folios and contents ranges checked.
- All three approved sample grids and the approved front-cover text/positions preserved.
- All used interior fonts embedded; 16-point minimum, page dimensions, grayscale content and text live areas checked.
- Calculated cover size/spine match the 206-page budget; no text enters the blank barcode reserve.

All 206 interior pages were rendered to PNG. Representative early/middle/late puzzle and answer pages, contents, closing QR page, cover wrap and two actual Edge screenshots were visually inspected. This is a complete automated content/geometry check with representative visual inspection, not a claim that a person manually solved 100 puzzles or visually examined every page.

The focused browser suite passes: 100 review choices, eight representative puzzle/answer pairs, correct image and page-reference changes, first/last boundaries, local PDF links, 390px single-column layout without overflow, and touch Previous/Next controls. New evidence is isolated in `planning/zenplay-2/evidence/book-word-search-full-20261214/`; earlier evidence is preserved.

The required permanent `npm run test:solitaire-design` regression passed all eight checks, with extra card captures disabled and evidence in this milestone's `solitaire/` subfolder. Broader app build/game suites were not repeated for these isolated book-only files.

## Cover and remaining print steps

The draft wrap reuses the exact approved front PDF page. It adds matching back-cover copy, a ZenPlay QR, blank barcode reserve and a spine provisionally calculated as 206 x 0.002252 = 0.463912 inches for black-ink white paper. The full draft dimensions are 17.713912 x 11.25 inches. These are local calculated dimensions, not evidence of comparison against an official KDP template.

The original generated illustration and its provenance/prompt remain in [the sample README](README.md#illustration-provenance). No image generation was repeated. The cover still needs final print-colour/resolution preflight and official template comparison before upload. The Sudoku ISBN must not be reused; this book has no ISBN assigned or printed. No new KDP draft, disclosure, upload, price, proof order or publication action was performed.

The QR points to `https://playadfree.games/games/word-search/`, with the address printed in the interior. The book includes all answers without requiring the site. Live destination and physical QR scan checks remain open, along with Amazon Print Previewer and a physical proof. The prior environment could not resolve the domain; no site-down diagnosis is made here.

No app/game/shared CSS or hosted service was changed by this book work. Other concurrent repository changes were left untouched. Website roadmap gates remain separate.

## Rebuild and recheck

From the repository root in PowerShell, using the runtime installed during this work:

```powershell
$wordSearchPython = 'C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1213-1200-0_26.1213.1200.0_x64__3k8sg7r9htsxt/dependencies/python/python.exe'
& $wordSearchPython books/word-search-pilot/build_batch.py
& $wordSearchPython books/word-search-pilot/build_book.py
& $wordSearchPython books/word-search-pilot/verify_book.py
node books/word-search-pilot/verify-book-preview.mjs
```

The plain-text vocabulary source is `word-banks-100.txt`. The generator does not call the live site or alter the app. Hashes in the batch, preflight and validation reports bind the tested files together. Changes to vocabulary or layout require rebuilding and rechecking those outputs.
