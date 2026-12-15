# Illustrated FreeCell Help

The owner accepted the Solitaire Help pilot and requested FreeCell next.
The owner subsequently accepted FreeCell and selected
[Sudoku next](SUDOKU-HELP-20261215.md). This follow-up preserves the approved
illustrated pattern; physical-device and release acceptance remain separate.

## Panel

Open **FreeCell → Help**. Three static examples introduce its distinct rules:

- Park one exposed card in an empty free cell; each of the four cells holds one card.
- Move a descending black 7/red 6 run onto a red 8. The space example explains
  that one empty cell and no empty columns allow two cards to move together.
- Start a foundation with an Ace and build upward in the same suit.

A short tip explains that any exposed card can start an empty column and that
keeping cells open gives more room for runs. The existing full rules, transfer
formula, keyboard controls, Undo/Hint/Replay guidance and tips remain in a native
disclosure below. Separate-save guidance, guide/installation links, Help extras,
related navigation and Close Help remain in their existing shared shell.

`src/components/help/FreeCellHelp.tsx` reuses the approved CSS without changing it.
The original static Pip, TeachingCard and Arrow drawings move unchanged into
`TeachingCards.tsx`, used by both Help panels. The approved Solitaire Help's
prerendered HTML is byte-for-byte identical between the prior pilot build and
this build. These diagrams do not invoke moves or change the live card renderer,
court artwork, preferences, saved games or rules.

## Validation

[Evidence](evidence/freecell-help-20261215/) retains one phone baseline and two
inspected final views: `help-light-390.png` and `help-dark-1280.png`.

- All ten existing FreeCell model/feedback tests pass.
- Production build including TypeScript, focused lint and 55-document SEO pass.
- All eight permanent Solitaire design groups pass, without extra captures.
- The existing illustrated-Help browser runner now accepts `--freecell`. Three
  groups and six layouts pass: 320/390/1280, both themes and enlarged text to 400%,
  readable diagrams, full rules, forced colours, modal focus, Escape/Close Help,
  identical saved-hand state, existing Solitaire/Sudoku Help and real worker-based
  offline reopening. A normal exploration award was dismissed before interacting
  with controls beneath it; no product award behaviour changed.
- The existing FreeCell browser suite passes moves, touch panning, keyboard
  selection, Undo, exact-deal Replay, home Continue, hints, completion recording,
  independent Klondike saves, responsive/accessibility modes and production offline.
  Its new build-directory override isolates evidence from other local work. No
  gameplay-suite screenshots or runtime exceptions.

The separate Vite SSR unit loader's timeout from the pilot is not requalified
here; the successful production SSR and HTML checks are separate evidence.
Unrelated full suites were not repeated. Physical-device, assistive-technology
and release acceptance remain separate from this local review.

Preview: `node_modules/.tmp/freecell-help-dist`, port 5188. No commit, push,
deployment, hosted change or publication.
