# One-game-at-a-time quality pass

The owner requested a quality and appeal pass across every game, one at a time.
Start with Solitaire, then FreeCell, Sudoku, Mahjong, Pairs, Word Search, Fifteen,
Noughts & Crosses and Flags. Solitaire and FreeCell have now received individual
passes; the remaining games are queued.

## Solitaire: ready for owner review

- A warmer menu with a card emblem, the current hand's draw mode, foundation
  progress and descriptive Appearance / Game Options choices.
- A compact cards-home count beside moves/time. Calm stats and Simple Mode still
  hide counts. The narrow-phone Appearance label stays on one line.
- Empty stock clearly offers recycling when waste exists, with the correct
  accessible action name. A completely empty stock is disabled.
- Requested hints clear stale invalid-move feedback and distinguish drawing from
  recycling. No-move feedback offers a useful next step without declaring the
  hand unwinnable.
- Safe finish is visible in the bottom rail when the existing engine proves that
  all remaining cards can go home; hints and feedback retain priority.

The approved Simplified default, vertical indices, Classic court framing, card
sizes, long-stack spacing, artwork collections and drag previews are retained.
Rules, save formats, statistics and progression are unchanged. No other game's
screen or shared shell was modified for this pass.

## Evidence and validation

[Evidence folder](evidence/solitaire-polish-20261214/) retains the baseline,
phone/desktop/menu/recycle/completed-hand screenshots and machine results.
Actual images were inspected, including long stacks at 320px and High Contrast.
The only narrow-phone adjustment is a scoped toolbar label rule.

- `npm run test:solitaire-polish`: four focused browser groups, including native
  touch recycle/Undo with exact saved-hand restoration, actual endgame completion,
  menu/options preservation and Simple Mode. Also checks 320px label fit/overflow.
- `npm run test:solitaire-design`: eight permanent groups, all six widths,
  collections, courts, print/contrast/Traditional and native drag gestures.
- `npm test`: 430 passing tests; typecheck, lint, build, 49-document SEO and six
  artwork tests pass.
- Existing `test:gameplay`: all eight established game shells, modal controls,
  real completion, saved-game continuity and production-worker offline play pass.
  FreeCell is outside that historical eight-game runner and unchanged here.

An initial focused-run failure was a test using “New game” instead of the existing
“New Game” completion label; corrected, then the suite passed. Its completed-hand
capture is retained as `completed-hand-390.png`.

Owner visual/human-game review and physical-device/assistive-technology acceptance
remain open under the permanent Solitaire contract. This is a local delivery;
no commit, push, hosted change or publication. Pause here before polishing the
next game.

## FreeCell: ready for owner review

Continued on the owner's “next plz” instruction, 14–15 December.

- Compact eight-column table fits a normal 390px phone with 44px cards; 430px
  gets 49px cards. At 320/360px and with enlarged pieces, the table pans instead
  of shrinking cards. The swipe note appears only when there is actual overflow.
- Shorter introduction, grouped move/home counts, available-cell badge and richer
  green cloth. At 390px the table starts around 157px down instead of 271px.
- One-row phone action rail, distinct Replay icon, feedback beside the actions
  and a dismiss/cancel control that does not add a fifth main action.
- The complete selected run is outlined. Legal occupied-column destinations and
  both ends of a requested hint are visible, alongside empty-slot highlights.
- Rejected moves explain single-card cells, foundation order, alternating colours
  or the actual run-transfer limit for that destination. Hints clear stale error
  feedback. The engine and save formats are unchanged.

[FreeCell evidence](evidence/freecell-polish-20261214/) retains the original game
delivery's phone/desktop baseline images, three current production-browser
captures, saved-theme dark review and machine results. A stale development-server
dependency cache prevented the initial fresh baseline read, so existing delivery
evidence was reused rather than overwritten. Current captures use a stable build.

`npm test` passes 435 tests, including three targeted feedback regressions.
Typecheck, lint, build and 51-document SEO verification pass. The expanded
`test:freecell` checks six widths, real touch panning/movement, keyboard/Escape,
selected-run and occupied-target highlights, invalid-move recovery, exact Undo,
confirmed Replay, Home Continue, actual completion/deduplication/save retirement,
untouched Klondike data and production-worker offline reopening. All eight
`test:solitaire-design` groups also pass, without additional captures.

The first FreeCell browser run reached completion but the test tried the duplicate
“New deal” button behind its modal. The test now explicitly chooses the visible
dialog action, and the full suite passes. The diagnostic is retained separately.

Local only: no Git operation, hosted mutation or publication. FreeCell is ready
for visual/human-game review; physical phone, installed-PWA and assistive-technology
comfort remain owner acceptance tasks. Next game: Sudoku.
