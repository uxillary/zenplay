# Cover revision 03 - owner review

**Amazon Print Previewer checked, 14 December 2026:** the owner requested checking the updated cover while keeping the book unpublished. Previewer displayed the revised cover, A J Charles author credit and 156-page count. Visual inspection with guides found cover text inside the trim guides, centred spine text, and Amazon's ISBN barcode in the reserved back-cover rectangle with no text overlap. The sidebar showed Quality Check guidance and No Issue Selected, with no blocking issue displayed. Approve was clicked in Previewer, returning to Content with the prior re-preview warning removed, Request proof enabled, and GBP 2.72 UK printing cost. Save as Draft then completed with **Your changes have been saved as a draft.** No pricing, proof order or publication action was taken. This was the requested cover inspection, not a fresh visual examination of all interior pages or a physical print proof. AI-disclosure edits remain with the owner. See `planning/zenplay-2/evidence/book-cover-previewer-20261214/remote-state.json`. This update supersedes the earlier pending-preview statements below.

**Approved and uploaded, 14 December 2026:** the owner accepted this cover and explicitly authorised replacing the draft cover while keeping the book unpublished. Its SHA256 matched the checked PDF before upload. KDP displayed the successful upload of `zenplay-sudoku-cover-v03-156p-REVIEW.pdf` and **Your changes have been saved as a draft.** The assistant used Save as Draft and did not enter pricing or submit for publication. Processing messages remained at the final save; Amazon Print Previewer has not checked version 03. The manual AI-disclosure section was left untouched as requested. See `planning/zenplay-2/evidence/book-cover-upload-20261214/remote-state.json`. The remainder below records the original review stage.

14 December 2026. The owner requested a cover revision based on the [market research](MARKET-RESEARCH-20261214.md), to see before any upload.

[Compare previous and revised covers](../../output/pdf/zenplay-sudoku-cover-03/review.html). [Full-wrap PDF](../../output/pdf/zenplay-sudoku-cover-03/zenplay-sudoku-cover-v03-156p-REVIEW.pdf).

The revised front uses a dark green title panel, stronger LARGE PRINT lettering, an Easy to Challenging line and a clear 100-puzzles / one-puzzle-per-page strip. It retains the genuine puzzle grid, cream-and-green identity, subtitle and A J Charles byline. The back now gives the exact 40 Easy / 40 Medium / 20 Challenging mix and describes the full-size paperback and readable solutions.

This is a separate vector PDF built by `build_cover_revision.py`. No website styling or game artwork changed. The original uploaded version 02 cover and its 156-page manuscript remain byte-for-byte unchanged. KDP was not opened or changed during this revision.

## Checks

- Full wrap remains 17.601312 x 11.25 inches for an 8.5 x 11-inch, 156-page black-ink/white-paper paperback; spine 0.351312 inches.
- Fonts are embedded; artwork is vector CMYK, with no transparency or raster print assets.
- Text matches the official KDP template's live areas; the blank barcode reserve matches its official rectangle exactly.
- Reconstructed printed front-cover grid matches puzzle 001's validated givens.
- Reviewed the rendered front, full wrap and a 160-pixel-wide comparison; all four images load in the real Edge review page and the 390-pixel layout has no horizontal overflow.
- Fresh evidence: `planning/zenplay-2/evidence/book-cover-20261214/`.
- The required permanent Solitaire design regression was attempted with captures disabled, but its browser connection timed out on Runtime.evaluate before reporting checks. No fresh pass is claimed; no game source or shared CSS was changed. Cover-specific PDF/template and real-browser review checks passed.

The PDF is for owner visual review. It has **not been uploaded**, and Amazon Print Previewer has not checked this cover. The AI-disclosure manual step and the existing unpublished KDP draft remain as recorded in [the upload note](KDP-UPLOAD-20261214.md).

To rebuild and check:

```powershell
$coverPython = 'C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1213-634-0_26.1213.634.0_x64__3k8sg7r9htsxt/dependencies/python/python.exe'
& $coverPython books/sudoku-pilot/build_cover_revision.py
& $coverPython books/sudoku-pilot/verify_kdp_template.py --research-cover
```
