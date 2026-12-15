# Illustrated Sudoku Help

The owner accepted the FreeCell panel and selected Sudoku next. Sudoku is ready
for owner visual review, using the same approved three-example Help layout.

## Panel

Open **Sudoku → Help**. Three static diagrams introduce:

- A 3 × 3 box completed by its highlighted 5, with an instruction to check the
  row, column and box before entering a number. The heading explains the full
  9 × 9 puzzle; each small diagram is explicitly labelled as one box.
- Pencil candidates 2, 5 and 8 in one unsolved square, and how Notes differs from
  a full-size entry.
- Two underlined 5s in one box, the optional Mistakes control, and the fact that
  an entry can also be incorrect without creating a duplicate.

A gentle-nudge tip explains Hint and Undo. The complete original rules, controls,
difficulty choices and tips remain in the disclosure underneath. Existing guide,
save/offline and installation guidance, game-owned Help extras and Close Help
remain available. There are no new preferences, auto-tutorials or engine actions.

`src/components/help/SudokuHelp.tsx` reuses the approved Help layout; its own
`sudoku-help.css` styles only the teaching diagrams. The live Sudoku grid, Notes,
Mistakes, Hint, focus behaviour and saved puzzle are unchanged. The approved
Solitaire and FreeCell panels are preserved.
Their prerendered Help HTML is byte-for-byte identical to the accepted FreeCell
build after this addition.

## Validation

[Evidence](evidence/sudoku-help-20261215/) retains one baseline and two selected
final views: `help-light-390.png` and `help-dark-1280.png`, visually inspected.
The dark conflict marker was brightened after the first render review; duplicate
digits also have underlines so colour is not the only cue.

- All 13 existing Sudoku model/persistence/entry-feedback tests pass.
- Production build including TypeScript, focused lint and 55-document SEO pass;
  the final contrast-only CSS adjustment receives a fresh client build.
- Eight permanent Solitaire design groups pass, with no new regression captures.
- The existing illustrated-Help runner now supports `--sudoku`. Three groups and
  six layouts pass: 320/390/1280, both themes, enlarged text to 400%, readable
  diagrams, full rules, forced colours, modal focus, Escape/Close Help, exact
  saved-puzzle preservation, existing Solitaire/Pairs Help and worker-based
  offline reopening. No runtime exceptions.
- The existing gameplay suite passes Sudoku entry, Notes, Erase, Undo, Hint,
  keyboard navigation, persistence, difficulty-dialog cancellation, responsive
  accessibility, genuine completion and production offline play. Its existing
  Mahjong and other shared-shell/Help checks pass too; no extra captures.

The earlier Vite SSR unit-loader timeout is not requalified here. Production SSR
and the 55 HTML documents pass separately. Unrelated full suites were not repeated.
Real-device, assistive-technology and release acceptance remain separate.

Preview: `node_modules/.tmp/sudoku-help-dist`, port 5188. Local only: no commit,
push, hosted change or publication. Other games keep their existing Help.
