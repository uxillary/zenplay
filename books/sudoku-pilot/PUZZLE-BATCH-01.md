# First book puzzle set - content review

**Layout follow-up:** the owner's next request to continue advances this content to [the complete manuscript](MANUSCRIPT-01.md). The batch data and this content-validation record are preserved unchanged.

12 December 2026. The owner asked to proceed one step at a time. This step prepares the puzzle content and difficulty balance. It does not assemble the full print manuscript, alter the cover, upload to KDP or publish anything.

[Open the visual review](../../output/books/zenplay-sudoku-batch-01/review.html). Browse every puzzle with Previous/Next or the selectors; Show solution reveals the answer. The review preserves the current cream/green brand direction but is not a print layout.

## Proposed balance

| Book numbers | Level | Count | Internal grading rule |
| --- | --- | --- | --- |
| 001-040 | Easy | 40 | Naked singles complete the solve |
| 041-080 | Medium | 40 | Naked singles stall; adding hidden singles completes the solve |
| 081-100 | Challenging | 20 | Singles stall; locked candidates and/or naked pairs complete the solve |

The final 20 are intended to add variety without requiring guessing or expert chain techniques. These are reproducible internal grades, not a universal Sudoku difficulty scale. Within each section, a documented reasoning-step score orders puzzles; it is an editorial heuristic rather than a measurement of human solving time. Human feedback on effort and comfort remains outstanding. No difficulty label is inferred from clue count.

## Creation and duplicate screening

Each candidate begins with a seeded randomized backtracking fill of an empty grid, instead of changing the digits of one fixed template. Clues are removed in 180-degree symmetric pairs, accepting removal only when one solution remains. Seeds, givens, solutions and every logical grading step are retained in the data.

302 candidates were considered: 100 accepted, 58 not solvable with the supported techniques, and 144 belonging to an already filled level. The accepted grids have 25-39 clues and 100 different completed solutions. These ranges are descriptive only.

All retained puzzles have different conservative equivalence fingerprints. The fingerprint combines the grouped row/column clue counts, box clue counts and digit frequencies, without depending on digit names or orientation. These quantities are invariant under digit renaming, row swaps within bands, column swaps within stacks, band/stack swaps and transpose, which generate the standard Sudoku symmetry group (including rotations and reflections). Any fingerprint collision is rejected even if it might be a distinct puzzle. Therefore differing retained fingerprints rule out equivalence under that group; this is a sufficient screen, not an exact canonicalisation algorithm. This batch had no fingerprint collisions.

The puzzle code is independently written for this project. Technique definitions were checked against [HoDoKu's locked-candidate explanation](https://hodoku.sourceforge.net/en/tech_intersections.php) and [naked-pair explanation](https://hodoku.sourceforge.net/en/tech_naked.php); no example puzzles, text passages or illustrations from those pages were reused.

## Verification

[Content-validation evidence](../../planning/zenplay-2/evidence/book-puzzles-20261212/content-validation.json) records:

- 100 valid puzzles and complete answers, with exactly one solution each, checked using the existing site's separate Sudoku rules/counter.
- 100 logical traces independently replayed using sets rather than the generator's bitmasks: 4,869 placements and 124 candidate removals. Every removal retains the true solution value.
- 100 independent lower-tier checks. Every Medium stalls under naked singles alone; every Challenging stalls under naked/hidden singles alone.
- 100 different equivalence fingerprints, plus 600 checks that the fingerprints survive the generators of the standard symmetry group.
- Deliberately corrupted answer, placement and elimination fixtures are rejected by the replay validator.
- A real Edge browser checked all three selectors (40/40/20 choices), answer reveal/reset and Previous/Next. The 390px review reflows to one column without horizontal overflow. One desktop capture is preserved in the new evidence folder.
- The permanent Solitaire regression passed all eight checks on one retry. The first run encountered the site's `Loading game` state during a control lookup; the failure note and retry log/results are preserved separately. No application code was changed to make the check pass.

The complete puzzle-data SHA-256 is `37a2f5f201fa5b1991628a51de2cd1038fe5a25baf0460506c656516c2c849ce`.

## Files and reproduction

- [Complete data with seeds and solve traces](../../output/books/zenplay-sudoku-batch-01/puzzles.json)
- [Puzzle/answer table](../../output/books/zenplay-sudoku-batch-01/puzzles.csv)
- [Visual review](../../output/books/zenplay-sudoku-batch-01/review.html)
- [Validation summary](../../output/books/zenplay-sudoku-batch-01/validation.json)

Run in order, using Node:

```powershell
node books/sudoku-pilot/build_puzzle_batch.mjs
node --experimental-strip-types books/sudoku-pilot/verify_puzzle_batch.mjs
node books/sudoku-pilot/build_batch_review.mjs
node books/sudoku-pilot/verify_batch_review.mjs
```

The JSON/CSV are production inputs, not KDP upload files. CSV grids use nine slash-separated rows so spreadsheet software does not round an 81-digit numeric field. The older three-puzzle samples remain unchanged. The browser review embeds only the fields needed to preview grids; full traces remain in the JSON, and its builder requires an exact match to the independently validated file hash.

## Next step

Review the 40/40/20 balance and a few representative puzzles. Then lay out the complete interior using the established KDP page size, mirrored margins, line widths and large type. Only after that can we fix the page count, rebuild the spine and make the final cover. KDP Previewer, printed QR checks and a physical proof are later stages.
