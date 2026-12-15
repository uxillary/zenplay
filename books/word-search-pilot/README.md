# Word Search visual pilot - 14 December 2026

**Full-book continuation:** the owner accepted this sample and authorised the 100-puzzle manuscript. See [the complete 206-page book and verification](FULL-BOOK-01.md). The original sample below is retained as historical evidence.

**KDP draft saved:** final cover preflight, file uploads and Amazon Print Previewer are complete; publication remains unsubmitted. See [the current KDP draft record](KDP-DRAFT-01.md).

The owner authorised one cover and three sample puzzle-and-answer spreads following the [book opportunity research](../BOOK-OPPORTUNITIES-20261214.md). This is that seven-page local review, not a complete 100-puzzle manuscript, full-wrap printer cover or KDP upload.

- [Browser review](../../output/pdf/zenplay-word-search-concept-01/review.html)
- [Printable PDF](../../output/pdf/zenplay-word-search-concept-01/zenplay-word-search-cover-and-three-spreads-REVIEW.pdf)
- [Cover and all spreads overview](../../output/pdf/zenplay-word-search-concept-01/concept-board.png)

The cover retains the approved Sudoku family's cream and forest-green hierarchy, A J Charles byline and calm tone, with an original teacup, flowers and robin illustration. Its **100 puzzles** promise describes the proposed finished book; this review contains three playable samples only. The three topics are In the garden, Something baking and By the seaside. Each puzzle has twelve words placed left-to-right or top-to-bottom, with no diagonal or backwards entries.

## Layout and checks

Each review page is 8.5 x 11 inches. Puzzle letters are 24 point, answer letters 22 point, word lists 18 point and the smallest interior text 16 point. The interior is black/grey on white. Solutions are intentionally a little smaller than puzzles while staying readable, and every answer is outlined before the letters are drawn. Print at Actual size / 100% to judge the physical reading experience.

The saved data records deterministic seeds and all answer paths. An independent exhaustive scan checks every listed word in all eight directions, requiring exactly one occurrence and an allowed placement. A separate Node implementation verifies all 36 words against the saved JSON. The PDF extraction checks all 864 printed grid letters against the intended puzzles/answers, page sizes, type sizes and text bounds. The limited accidental-word screen is supplementary, not a guarantee against every possible unintended string.

The actual rendered PDF pages and real Edge desktop screenshots have been inspected. The focused browser check confirms seven labelled images load, the printable PDF link is correct, two-column spreads reflow to one column at 390px without horizontal overflow, and section navigation works. Evidence is isolated under `planning/zenplay-2/evidence/book-word-search-concept-20261214/`, preserving the Sudoku evidence. See `preview-checks.json` there and the output's `verification.json` for machine-readable results.

The permanent `npm run test:solitaire-design` regression also passed all eight checks, with additional card screenshots disabled and its results isolated in this milestone's `solitaire/` subfolder. No application source changed, so broader gameplay/build suites were not repeated for this book-only sample.

The last answer page includes a vector QR and printed `playadfree.games` address, linking to `https://playadfree.games/games/word-search/`. Its payload matches the clickable PDF link. The prior research environment could not resolve the destination; live availability and a physical QR scan remain unverified. All sample answers are included in the PDF without requiring a website visit.

No game source, shared CSS, website deployment, KDP draft, proof order or publication was changed. No ZenPlay website release or owner acceptance gate is closed by this book review. The app's existing small Word Search catalogue was not repackaged as a finished print collection.

## Rebuild

Use the installed Codex bundled Python runtime; the ordinary `python` shim on this PC is not configured. For the runtime available when this review was made:

```powershell
$wordSearchPython = 'C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1213-1200-0_26.1213.1200.0_x64__3k8sg7r9htsxt/dependencies/python/python.exe'
& $wordSearchPython books/word-search-pilot/build_concept.py
node books/word-search-pilot/verify-preview.mjs
```

The script uses ReportLab, pypdf, pdfplumber, Pillow and Poppler. It creates local PDFs, page renders, data and the review page. It never calls image generation, KDP or the live site. Full-book production, a final cover template, print colour/resolution preflight and physical proof follow owner visual feedback.

## Illustration provenance

Generated using the **built-in image-generation tool**, not the CLI/API fallback. The original output was copied into `assets/everyday-pleasures-v01.png`; it is placed unchanged in the PDF, with all actual cover text typeset separately. Preserve this provenance for accurate disclosure before a future KDP upload. No disclosure form was opened or changed.

Final generation prompt:

> Use case: illustration-story. Asset type: original illustration to place on a ZenPlay large-print word-search paperback cover. Create an elegant, warm editorial gouache and fine coloured-pencil illustration on a perfectly flat warm cream background (#f4efe4), landscape composition about 3:2. A forest-green ceramic teacup on saucer at lower centre-right, a small terracotta pot of white daisies and subtle yellow blooms to the left, sprigs of sage-green garden foliage arching loosely around them, and a charming British robin perched on a thin twig to the right. Gentle morning light, sophisticated adult gift-book aesthetic, hand-painted fine detail, muted forest green #274e3c, cream, muted antique gold #92703c and small warm terracotta accents. Composition is one compact airy still life with generous plain cream breathing room around its edges. Not a photograph and not a mockup. No text, no letters, no numbers, no book, no frame, no watermark. Art only; exact title and actual puzzle grid will be typeset separately.
