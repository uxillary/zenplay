# Word Search KDP draft - 14 December 2026

**Complete and unpublished.** The owner authorised final cover checks and a KDP draft like Sudoku, explicitly excluding publication. KDP Bookshelf was checked after saving and reloading; it shows **Paperback / Draft / GBP 8.99** for this new title.

- [Open the saved KDP content draft](https://kdp.amazon.com/en_US/print-setup/paperback/RE9AJZV3P79/content)
- Draft ID: `RE9AJZV3P79`
- Title: **ZenPlay Large-Print Word Search**
- Subtitle: **Inspired by everyday pleasures**
- Author: **A J Charles**
- Separate free KDP ISBN: **9798152641103**
- Imprint: **Independently published**

## Uploaded and checked

The 206-page manuscript is byte-for-byte identical to the complete book that passed all 100-puzzle/100-answer checks. It has not been re-typeset. The upload filename is `zenplay-word-search-interior-206p-PRINT.pdf`.

The cover was prepared separately as `zenplay-word-search-cover-206p-PRINT.pdf`, preserving the accepted artwork, copy and all front-cover text positions. The illustration was reduced from 390 x 260 points to 368.64 x 245.76 points, centred in the same area, so its native 1536 x 1024 pixels meet 300 dpi without upscaling. An installed sRGB-to-USWebCoatedSWOP colour transform produces DeviceCMYK artwork and vectors; no colour profile is embedded in the upload. QR black is pure K. The original RGB asset, sample and draft wrap are retained.

The official KDP Cover Calculator template was downloaded for paperback, 8.5 x 11 inches, 206 pages, black/white, white paper, left-to-right. Dimensions match the calculator display: **17.714 x 11.25 inches**, **0.464-inch spine**. Fractional artwork dimensions are 17.713912 x 11.25 inches; the template's PDF page boundary truncates the width to integer points, while its actual guide artwork matches to under 0.001 point. Spine text, front/back live areas and the blank barcode reserve match the actual template. All cover fonts are embedded, and no transparency, layers, RGB content, encryption or guide marks enter the upload file.

The rendered final colour cover and guide overlay were inspected. The guide overlay is a separate CHECK-ONLY file and was not uploaded. Local preflight evidence is `planning/zenplay-2/evidence/book-word-search-kdp-20261214/cover-preflight.json`.

## Actual Amazon Print Previewer

Both upload-success messages were observed. Amazon Print Previewer opened successfully and displayed the matching author, 206-page count and processed cover. The cover was inspected with guides: text remains inside the safe areas, spine text stays within the spine guides, and Amazon's generated ISBN barcode occupies the reserved back-cover space without covering text or the ZenPlay QR.

The actual converted contents/first-puzzle spread (pages 4-5) and final answer spread (pages 204-205) were also visually inspected. The Quality Check pane displayed guidance and **No Issue Selected**, with no blocking issue displayed. **Approve** was clicked in Print Previewer; this is preview acceptance, not publication. The Content summary subsequently confirmed 206 pages, 8.5 x 11 inches, black-and-white white paper, no interior bleed and matte cover. Request proof is enabled. KDP shows UK printing cost **GBP 3.32**.

This is representative Amazon visual inspection plus complete local printed-content validation. It is not a claim that all 206 pages were manually inspected in Amazon or that a physical proof has been reviewed.

Actual browser evidence:

- `previewer-cover.jpg`
- `previewer-first-puzzle.jpg`
- `previewer-final-answers.jpg`

These are in `planning/zenplay-2/evidence/book-word-search-kdp-20261214/`. The earlier book checks, browser checks and eight permanent Solitaire design regression checks remain the accepted evidence for the unchanged interior/app; broad app suites were not repeated for the isolated cover export and KDP setup.

## Saved listing and pricing

Details were saved and reopened. Description, author, title/subtitle, seven keyword candidates, UK primary marketplace and the large-print flag persisted. The low-content flag remains off; this is a varied activity book. The live UK chooser did not offer a dedicated Word Search placement in the inspected puzzle branch, so the accurate category saved is **Books > Sports, Hobbies & Games > Hobbies & Games > Puzzles & Quizzes > Brain Teasers**. No unrelated category was added.

The complete description and field values are preserved in `listing-saved.json`. Keywords are accurate research candidates, not verified high-volume or winning terms.

The new draft accurately discloses AI-generated text as **Entire work, with minimal or no editing**, images as **One or a few AI-generated images, with minimal or no editing**, and translations as **None**, with ChatGPT named for text and images. Choices/tool fields persisted after reload; the accuracy confirmation was checked for these uploaded files. The earlier manual-disclosure instruction concerned the separate Sudoku draft; that book was not edited during this work.

All territories/worldwide rights remain selected. The draft UK list price is **GBP 8.99**, with KDP-derived prices saved for thirteen other marketplaces; prices were read back after reload. Expanded Distribution remains off. The UK editor displays 60% and **GBP 2.07 royalty after printing**, before other costs. This is saved draft pricing, not an advertised offer or a profitability forecast.

Only **Save as Draft** was used on the pricing page. **Publish Your Paperback Book was not clicked.** The final Bookshelf row explicitly shows Draft. No proof request, proof purchase, publication, paid advertising, change to another title, Git publication or site deployment occurred.

## QR and remaining physical check

The actual QR destination `https://playadfree.games/games/word-search/` was opened in a browser. It displayed **Free Word Search, No Adverts - ZenPlay**, the Word Search heading and the live Animals puzzle. This resolves the earlier environment DNS uncertainty for the live destination. A scan from a physical printed proof remains unverified. No physical proof was ordered; print colour, binding comfort and physical QR scanning remain owner proof-stage checks before publication.

## Files and provenance

- [Uploaded print cover](../../output/pdf/zenplay-word-search-kdp-01/zenplay-word-search-cover-206p-PRINT.pdf)
- [Uploaded manuscript](../../output/pdf/zenplay-word-search-kdp-01/zenplay-word-search-interior-206p-PRINT.pdf)
- [Final front-cover render](../../output/pdf/zenplay-word-search-kdp-01/print-front-cover.png)
- [Print preflight](../../output/pdf/zenplay-word-search-kdp-01/print-preflight.json)

SHA256 values were verified again after upload:

```text
Interior: da6c302be27334e67d6ac96f22cf94108b69cfe55a1276a3de97d5694e7e1b1c
Cover:    64cfc8c42a940484832a563d6d3d735c5c105a8376cb523da336c1947c88c071
```

Rebuild only the print package with `prepare_kdp_files.py`, using the bundled Python runtime described in [the full-book notes](FULL-BOOK-01.md#rebuild-and-recheck). Its preflight's Previewer flag describes export time; the later completed remote approval is recorded separately in `remote-state.json`. Rebuilding produces a new cover hash and does not itself update or re-approve KDP.
