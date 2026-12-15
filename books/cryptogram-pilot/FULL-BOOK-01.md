# Complete Cryptograms book - 15 December 2026

The owner accepted the cover and visual pilot, then requested the full 100-puzzle book. This delivers the complete local manuscript in the approved style, with a matching draft full-wrap cover. The original nine-page pilot, cover illustration and evidence are preserved.

- [Browse all 100 puzzles, hints and answers](../../output/pdf/zenplay-cryptogram-book-01/review.html)
- [242-page manuscript](../../output/pdf/zenplay-cryptogram-book-01/zenplay-cryptograms-interior-242p-REVIEW.pdf)
- [Matching draft cover wrap](../../output/pdf/zenplay-cryptogram-book-01/zenplay-cryptograms-cover-242p-DRAFT.pdf)
- [Visual overview](../../output/pdf/zenplay-cryptogram-book-01/book-overview.png)
- [Complete printed-content validation](../../output/pdf/zenplay-cryptogram-book-01/printed-content-validation.json)
- [Editable 100-message source](messages-100.txt)

## The full edition

100 original messages, organised into ten collections: Home comforts, In the garden, Beside the sea, Something in the kitchen, Little days out, Creative afternoons, Books and quiet company, Through the seasons, Small surprises and A slower pace. Each collection contains ten puzzles, with distinct titles, messages, codes and full-alphabet mappings. These are messages written for ZenPlay with ChatGPT, not a compilation of attributed quotations. The source text and all seeds/mappings are retained.

The three approved sample messages, ciphertexts, substitution keys and hints appear unchanged as puzzles **001, 011 and 021**. Their page references and numbers are updated. Some code lines reflow for the full book's mirrored one-inch inside and three-quarter-inch outside margins. The approved 22-point code letters, 26-point answers, writing lines, A-Z tracker, Georgia/Arial/Consolas hierarchy and minimum 18-point interior text remain. The final cover reuses the actual approved front PDF page; its text and positions were compared against that source.

The 8.5 x 11-inch, no-bleed interior has 242 pages:

| Pages | Contents |
| --- | --- |
| 1-4 | Title, book introduction, worked solving guide and contents |
| 5-104 | 100 puzzles, one per page |
| 105 | Optional-hints introduction |
| 106-139 | 300 hints, three per puzzle, up to three puzzles per page |
| 140 | Answer-key guide |
| 141-240 | 100 answers, one per page, with the code letters used |
| 241-242 | ZenPlay invitation/QR and notes |

Keeping each answer on its own page preserves the approved 26-point text. Every puzzle gives both hint and answer page numbers; every answer points back to its puzzle and hints. The paper book is complete without a device or account.

## Verification

The independent `verify_book.py` reopens the actual exported PDF without importing the builder. It checks the source messages against the saved data, decodes every substitution and reads every printed cipher/answer. It also checks the positions of all code characters and writing lines, all printed hints and letter keys, folios, cross-references, type sizes, fonts and mirrored margins.

Completed printed-content checks:

- 100 printed puzzles, 100 printed answers and 300 printed hints.
- 9,489 printed code characters, 7,808 letter-writing lines and 1,991 printed letter-key pairs.
- 400 puzzle/answer help references, 242 folios and ten contents ranges.
- Three approved sample ciphers/keys/hints retained and approved front-cover text/positions preserved.
- All used fonts embedded; interior DeviceGray vectors, 18-point minimum and intended page dimensions/margins.
- All mappings are bijective, have no self-mapped letters and differ between puzzles; all source messages, titles and ciphertexts are distinct.
- The back-cover barcode reserve is clear of text; calculated wrap size and spine agree with the final page count.

One draft hint incorrectly referred to THE in a message without that word. The independent check caught it; it was replaced with AND from the actual message, then the full book was rebuilt and all checks rerun. The final verified PDF hash is recorded in the validation report and preflight. This is evidence for the final file, not an assertion about earlier exports.

All 242 pages were rendered. Representative early/final puzzles, the fullest five-line puzzle, the longest answer, instructions, contents, corrected hints, closing QR, overview and draft wrap were visually inspected. This is complete automated content/geometry verification with representative visual review; no claim is made that a person manually solved all 100 messages or visually examined every page. The machine checks do not prove that every puzzle has only one plausible English-language solution or establish enjoyable difficulty. Full-book owner/editorial and physical comfort review remain.

The full-book browser suite passed: 100 choices, eight representative puzzle/hint/answer sets, matching page references, local PDF links, optional hint/answer reveals, reset of revealed help when changing puzzles, first/last boundaries and 390px single-column/touch controls without overflow. Two actual Edge screenshots were inspected. JavaScript independently decrypted all 100 saved puzzles and checked all 300 hints. Initial browser attempts hit transient startup/navigation timeouts; the final run completed successfully against the verified manuscript hash.

The required permanent Solitaire design regression passed all eight groups, with additional captures disabled. Browser evidence and regression results are recorded under `planning/zenplay-2/evidence/book-cryptogram-full-20261215/`. Earlier pilot evidence remains separate. No app or shared CSS change is involved; broader game/build suites were not repeated for this isolated book work.

## Cover and QR

The front artwork and typography remain the owner-approved concept. A matching back cover adds the book's actual features, optional ZenPlay QR and blank ISBN-barcode reserve. The provisional white-paper spine is 242 x 0.002252 = **0.544984 inches**; full draft size **17.794984 x 11.25 inches**. These are local calculations, not a comparison with an official current printer template.

Final template, bleed/safe-area qualification, RGB-artwork colour/resolution preparation, separate ISBN, accurate AI disclosures, KDP Print Previewer and physical proof remain production steps. The original illustration provenance/prompt is in [ART-PROVENANCE.md](ART-PROVENANCE.md). No new image was generated. Full text and image generation must be accounted for accurately before an eventual KDP upload.

The interior QR links to `https://playadfree.games/`, with that owned-domain address printed beside it. Its quiet zone and two clickable PDF link annotations are checked. The same destination was opened successfully during the 14 December pilot; live availability was not refreshed in this full-book task, and no physical print scan has been performed. The book promises more ZenPlay games, not an online cryptogram game.

No KDP draft, upload, price, proof order, purchase, publication, advertising, website deployment, app change or Git publication was performed. No existing release gate is closed by this local book delivery.

## Rebuild and check

From the repository root in PowerShell:

```powershell
$cryptogramPython = 'C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1213-1200-0_26.1213.1200.0_x64__3k8sg7r9htsxt/dependencies/python/python.exe'
& $cryptogramPython books/cryptogram-pilot/build_book.py
& $cryptogramPython books/cryptogram-pilot/verify_book.py
node books/cryptogram-pilot/verify-book-preview.mjs
```

The builder reads the editable messages and preserved pilot data, writes the manuscript and draft cover, renders pages and creates the local review. It never calls image generation, KDP or the live site. The independent verifier binds its results to the current source, data and PDF hashes. Rebuilds must be rechecked before using their files for print production.
