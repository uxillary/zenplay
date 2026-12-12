# ZenPlay Sudoku - Amazon KDP production sheet

Prepared 12 December 2026. These settings are the production baseline for the first paperback, not an assertion of acceptance by Amazon. [Machine-readable settings](kdp-settings.json) drive the new print-layout export. The earlier concept and its evidence are preserved.

**Complete-manuscript follow-up:** [the current 156-page interior and matching cover](MANUSCRIPT-01.md) supersede the eight-page sample and provisional 160-page cover as the current review pair. The historical dimensions and sample links below describe that earlier stage. Author/rights-holder, ISBN, exact template, Amazon Previewer and physical proof remain outstanding.

## Files to review now

- [KDP layout review](../../output/pdf/zenplay-sudoku-kdp/review.html)
- [Eight-page interior sample](../../output/pdf/zenplay-sudoku-kdp/zenplay-sudoku-interior-SAMPLE.pdf)
- [Provisional 160-page full-wrap cover](../../output/pdf/zenplay-sudoku-kdp/zenplay-sudoku-cover-DRAFT-160p.pdf)
- [Preflight results](../../output/pdf/zenplay-sudoku-kdp/preflight.json)

**Do not upload these as a complete book.** The interior contains three puzzles, is below KDP's 24-page minimum, and does not match the proposed 160-page spine. The full manuscript and final cover are still to be produced. No KDP account or listing has been changed.

## Paperback Content settings

| KDP field | Working selection |
| --- | --- |
| Book format | Paperback |
| Interior | Black ink and white paper |
| Trim size | 8.5 x 11 inches / 215.9 x 279.4 mm |
| Bleed | No bleed (interior only) |
| Cover finish | Matte |
| Manuscript | A complete PDF of individual portrait pages, without the cover |
| Cover | Separate one-page PDF containing back, spine and front, with bleed |
| Barcode | Let KDP add its ISBN barcode; keep its area clear |

The selected trim supports a black/white paperback of 24-590 pages, so the proposed 160 pages fit. The finished page count must include all opening, puzzle, solution and closing pages, but exclude the cover. See [KDP trim, bleed and margins](https://kdp.amazon.com/en_US/help/topic/GVBQ3CMEQW3W2VL6).

## Interior export and layout

PDF pages are exactly **612 x 792 points**. No bleed, printer marks, annotations, layers or encryption. Type is embedded; the interior uses grayscale vector objects rather than screenshots. The review PNGs are previews only and must never be used to build the print manuscript. If raster artwork is introduced, check its effective resolution at printed size against the [300 DPI export guidance](https://kdp.amazon.com/en_US/help/topic/G202145060).

Our comfort margins are **1 inch inside and 0.75 inch outside/top/bottom**, mirrored on alternating pages. They exceed KDP's 160-page minimum gutter of 0.5 inch and its 0.25-inch outer minimum. A 6.75-inch square puzzle grid still fits. The inside is on the left of odd/right-hand pages and the right of even/left-hand pages. Folios follow physical sample page order, without counting the cover.

Minor grid lines are **0.75 pt**, with **1.6 pt** box boundaries. All interior text, including page numbers, is at least **16 pt**; puzzle digits are **30 pt**, solution digits **18 pt**. The larger numbers preserve the proposed large-print experience. The first concept had 0.4 pt grid lines and 11 pt folios; those were design samples and are replaced in this production export. These checks follow [KDP's submission guidance](https://kdp.amazon.com/en_US/help/topic/G201857950). The 16 pt whole-interior target is our accessibility specification; verify the Large Print option's current wording in the actual listing form before selection.

## Full-wrap cover geometry

For **160 pages, black ink, white paper**, KDP's published spine factor gives:

| Measurement | Inches |
| --- | --- |
| Back cover trim | 8.5 x 11 |
| Spine | 0.36032 |
| Front cover trim | 8.5 x 11 |
| Outer bleed | 0.125 on all four outer edges |
| Full PDF | **17.61032 x 11.25** |

The new cover uses CMYK vector objects and embedded fonts. Important front/back content stays 0.375 inch inside trim. A 2 x 1.2-inch white area is reserved at the lower right of the back, 0.25 inch from its bottom and spine edge; it is deliberately empty, with no invented ISBN or barcode. The slim spine has restrained 12 pt text with clearance on either side. The thin perimeter border from the concept is removed to avoid visible unevenness from ordinary cutting variation.

These are formula-based draft dimensions. Once the final manuscript fixes the page count, download the exact [KDP Cover Calculator template](https://kdp.amazon.com/cover-calculator) using Paperback / Black & white / White / Left to Right / Inches / 8.5 x 11 / actual page count. Compare the cover to it, then remove all template guides before export. Paper or page-count changes require rebuilding the spine. See [KDP cover creation](https://kdp.amazon.com/en_US/help/topic/G201953020) and [barcode guidance](https://kdp.amazon.com/en_US/help/topic/G5HDYGP4BXLX4RUW).

## Listing setup draft

| Field | Draft / action |
| --- | --- |
| Language | English |
| Title | ZenPlay Large-Print Sudoku |
| Subtitle | A little time, just for you. |
| Author display name | ZenPlay proposed; confirm before assigning an ISBN |
| Low-content checkbox | Leave unchecked for this original puzzle/activity book |
| Large Print | Select if offered and supported by the final complete interior |
| ISBN | Recommend free KDP ISBN for a first Amazon-only print edition; owner choice remains open |
| Primary marketplace | Amazon.co.uk proposed |
| Initial list price | GBP 8.99 proposed; verify final calculator result |
| Territories | Select only those for which the owner holds publishing rights |
| Categories | Choose the available, accurate Sudoku/puzzle categories in the live form |
| Expanded Distribution | Leave off for the initial pilot |

Puzzle books are [generally separate from low-content notebooks](https://kdp.amazon.com/en_US/help/topic/GGE5T76TWKA85DJM). A free KDP ISBN costs nothing but is for KDP use and shows **Independently published** as the imprint. Buying an ISBN allows a registered publisher imprint and wider use. No ISBN has been assigned or purchased; see [KDP ISBN choices](https://kdp.amazon.com/en_US/help/topic/GTJ8LBXL6Z4WV5QX).

Keep cover, title page and listing title/subtitle consistent. The current cover's 100-puzzle claim belongs to the proposed complete edition. Do not claim a validated easy-to-hard range, medical benefits or unsupported readership outcomes. Difficulty labels will follow technique grading, not clue counts. Draft keywords can be prepared after the manuscript's actual contents are fixed.

AI-written introductory text is present in this draft. If retained, answer KDP's AI-generated text question accurately; edits alone do not make it merely AI-assisted. Review the final vector-art provenance against the image question too. The grids are produced by deterministic Sudoku code written during this work, not copied from another puzzle book. Record that method rather than assuming it settles every disclosure field. [KDP content and AI disclosure policy](https://kdp.amazon.com/en_US/help/topic/G200672390).

## Remaining production sequence

**Puzzle-content follow-up:** the [first 100-puzzle batch](PUZZLE-BATCH-01.md) now passes independent uniqueness, logical-trace, lower-tier and equivalence-screen checks. Its proposed 40/40/20 balance is ready for content review. This completes the automated content preparation in step 1; human difficulty feedback and the complete print layout remain separate.

1. Make 100 varied puzzles, grade them by solving techniques and screen out repeated/equivalent puzzles. Independently verify unique solutions and that every printed answer matches its puzzle.
2. Lay out the complete interior, with one puzzle per page and two readable solutions per page. Keep opening pages useful rather than padding to 160. Add confirmed author, rights-holder and ISBN information where needed; never print guessed identifiers.
3. Fix the real page count, rebuild the full-wrap cover and check against KDP's exact template. Update the price calculation if the length changes.
4. Run local preflight, then KDP Print Previewer against the complete pair of files. Inspect all flagged pages, inside margins, page order, barcode space and solution references.
5. Check the live website address and scan the printed QR. Order a physical proof when authorised, and inspect writing comfort, binding, number size, grid visibility and colour. The public domain could not be resolved from this environment during the earlier concept check; availability is not verified by these local layout checks.
6. Finalise listing details, rights, disclosure, territories and price; publication is a separate owner action.

Build: run `books/sudoku-pilot/build_kdp_sample.py` with the bundled Python runtime. It uses the original verified sample data but exports a new production layout; it does not overwrite the original concept. The preflight checks page dimensions/counts, mirrored type bounds, minimum font/line sizes, embedding, absence of annotations/encryption/layers, vector artwork and file hashes. It is a local check, not a substitute for Amazon's Previewer or a physical proof.

## Verification completed

Both new PDFs passed local preflight. All eight interior pages and the cover were rendered and visually reviewed. The actual PDF colour operators are exclusively grayscale for the interior and CMYK for the cover; all four used typefaces are embedded. The new HTML review loaded all nine images in Edge and reflowed at 390px without horizontal overflow. The original three puzzles passed the existing application's independent rules and unique-solution counter again. The permanent `test:solitaire-design` regression passed all eight checks, with additional game screenshots disabled. Fresh results and one browser overview are in `planning/zenplay-2/evidence/book-kdp-settings-20261212/`. No application source, deployment or KDP account was changed.
