# One-game-at-a-time quality pass

The owner requested a quality and appeal pass across every game, one at a time.
Start with Solitaire, then FreeCell, Sudoku, Mahjong, Pairs, Word Search, Fifteen,
Noughts & Crosses and Flags. All nine games have now received their first
individual polish passes, with owner review and existing device/release gates
still open.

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

## Sudoku: ready for owner review

15 December: continued with Sudoku on the owner's next-game instruction.

- Distinct pencil mode: dashed number keys, a pencil badge and pressed/highlighted
  keys for the notes already marked in the selected cell. Number mode highlights
  the selected cell's value without disabling any key.
- A filled Hint returns to number mode, so the controls agree with the new entry.
  Cell navigation clears stale feedback; given cells explain that they are clues.
- Mistake feedback names duplicate rows, columns or boxes and otherwise explains
  the existing solution mismatch. Turning Mistakes off clears that feedback and
  still permits entry without revealing errors.
- Illustrated difficulty cards have concise descriptions, a clear selection mark
  and the existing safe start/cancel flow. The accepted 9×9 board, given/entered
  inks, responsive keypad, counts, handedness and accessibility settings remain.
- The existing blank feedback area now offers a contextual first step. Count
  indicators have a short explanation; Calm statistics still hides visual counts.

All new styles are in `src/games/sudoku/ui/sudoku-polish.css`, scoped to Sudoku.
No puzzle generation, engine, save schema, challenge identity or reward rule was
changed. Daily/weekly ports retain the same shared screen and puzzle engines.

[Evidence](evidence/sudoku-polish-20261215/) preserves fresh phone/desktop baseline
captures and three current production-browser views of notes, the difficulty
picker and desktop play. Browser review exposed a sub-pixel overflow of the
controls in 320×740 High Contrast; a smaller selection-row minimum fixes it.

The full suite passes 437 tests, including two feedback regressions. TypeScript,
lint, the production build and 53-document SEO verification pass. Expanded
`test:gameplay` checks mistake-feedback privacy, current/pressed number keys,
Hint mode, native touch and keyboard entry, notes/erase/Undo, unchanged-session
reload, safe difficulty cancellation, responsive/accessible layouts, completion
and production-worker offline play. `test:puzzles` checks both puzzle workspaces
and their existing gestures/reflow; `test:solitaire-design` protects the approved
Solitaire layout without new captures.

Concurrent work briefly changed an editorial type during the first build, then
another build removed shared `dist` during prerendering. Verification uses the
isolated `node_modules/.tmp/sudoku-polish-dist` output instead. Existing browser
and SEO runners accept `ZENPLAY_TEST_BUILD_DIR` with the normal `dist` default;
this avoids collisions without changing publication configuration. The existing
production preview at port 5188 serves the isolated reviewed build.

Local only, ready for visual/human-game review. Physical devices, real zoom,
assistive technology and installed-PWA release acceptance remain open. No Git
operation, hosted mutation or publication. Next game: Mahjong.

## Mahjong: ready for owner review

15 December: the owner explicitly selected Mahjong as the next polish pass.

- A stable feedback rail previews the actual selected tile, or both hinted tiles,
  alongside their names. The previews reuse the current vector face renderer.
- Requested hints remain visible while panning or changing views. Clear and Escape
  dismiss them; selection, Undo and a new board retain their normal clearing
  behaviour. Hint availability, earned credits and matching rules are unchanged.
- Selection explains when no matching partner is currently free, and that any
  two free flowers or any two free seasons can match. Hint announcements name both
  tiles, including unlike bonus tiles, instead of referring only to highlights.
- A compact available-match badge uses correct singular/plural wording. View
  buttons have a 44px minimum height. Dialog actions use the dialog's paper/ink
  colours, and no-match guidance has a clear table-colour panel.

All new CSS is scoped in `src/games/mahjong/ui/mahjong-polish.css`. The accepted
Turtle slots, tile artwork, layering, footprint/hit tests, Enlarge default, Fit
overview, native panning, Large free tiles, materials, labels and appearance
preferences remain. No engine, save schema, statistics, progression or hosted
behaviour changed. The taller feedback rail uses the existing adaptive board fit;
enlarged tiles remain at least 52px wide.

[Evidence](evidence/mahjong-polish-20261215/) contains fresh phone/desktop baseline
captures and three inspected final views: enlarged phone hints, desktop jade and
accessible large free tiles. Historical milestone evidence remains intact.

`npm test` passes 439 tests, including free/covered/removed partner and bonus-tile
feedback regressions. Typecheck, full/focused lint, the isolated production build
and 53-document SEO verification pass. `test:mahjong` passes nine groups covering
seven layouts, exact-save resume, touch pan/match/Undo, live previews, persistent
hints and dismissal, native keyboard/focus, appearance persistence/contrast,
accessible large targets, actual endgame completion and production-worker offline
play. The existing all-eight-game/offline browser suite also passes. The permanent
Solitaire safeguard is recorded separately under `solitaire/`, with no new captures.

The first contrast assertion selected a preview choice rather than Done and
misread CSS `color(srgb ...)` values. The selector/parser were corrected; the
complete Mahjong suite then passed. This was a test error, not evidence of an
unresolved product contrast defect.

The reviewed production build is isolated in `node_modules/.tmp/mahjong-polish-dist`
and served at port 5188. `test:mahjong` now accepts the same optional isolated build
directory as the other browser runners and a new evidence directory/capture list;
normal defaults are retained.

Local only, ready for visual/human-game review. Physical phone reach/panning,
assistive technology and installed-PWA release acceptance remain open. No commit,
push, hosted mutation or publication. Next game: Pairs.

## Pairs: ready for owner review

15 December: continued on the owner's explicit Pairs request and updated preference
for visual metaphors, few captures and proportionate testing.

- Revealed pictures sit in coloured medallions. Found pairs receive a compact
  check stamp; selection, mismatch and hint treatments remain distinct.
- A collection row fills with pictures only after their pairs are found. Empty
  slots disclose no future pictures. The text count and accessible progress label
  remain; short landscape places the collection beside the board title.
- The board-size picker shows miniature 12/16/24-card arrangements beside its
  existing choices. Confirm/cancel still protects the current board.
- Initial guidance is visible; reveal/match feedback names the picture. A finished
  hint now says it has finished instead of leaving a stale countdown message.

The accepted card proportions, board sizes, indigo backs, face artwork, large-card
alternative, 2.2-second mismatch delay, 3-second Hint, puzzles, saves, statistics,
Daily/weekly ports and progression are preserved. Styles are isolated in
`src/games/pairs/ui/pairs-polish.css`; no engine or save schema changed.

[Evidence](evidence/pairs-polish-20261215/) contains two fresh baseline views and
three final inspected captures: phone play, dark 12-pair board and size picker.
Layout review corrected short-landscape spacing and decorative-marker overflow
at greatly enlarged text sizes.

Passed: 10 existing Pairs model/persistence/accessibility tests; focused lint;
production build including TypeScript; 55-document SEO verification; and all eight
permanent Solitaire design groups, without captures. The existing remaining-game
runner now offers `--pairs-only` and isolated build/evidence options. Its Pairs run
passes 30 layouts across all sizes, both themes, phone/tablet/desktop/landscape,
large pieces and enlarged text/contrast/focus. Actual touch checks cover mismatch
locking, timed Hint return, exact single-card resume, collection updates, safe
size-change cancellation, complete six-pair play, one completion record, and
production-worker offline reopening/reveal/save. No runtime exceptions.

The full unit suite and unrelated game browser suites were not repeated for this
isolated polish. A temporary concurrent editorial type edit blocked one build;
the completed editorial type and final Pairs build subsequently pass. The local
reviewed build is `node_modules/.tmp/pairs-polish-dist`, served at port 5188.

Local only: no commit, push, hosted change or publication. Physical-device and
human-game review remain owner acceptance tasks. Next game: Word Search.

## Word Search: ready for owner review

15 December: continued on the owner's explicit Word Search request.

- Original line-art stamps identify the six existing themes in the playing
  heading and grouped theme picker. Each theme retains its two existing puzzles;
  dated challenges retain only their pinned puzzle.
- The word list is a visual checklist. Empty circles become checks and the found
  word's background follows its existing grid-trail colour. Overlapping trails,
  found-letter underlines and accessible word states remain.
- The selection readout shows the letters actually being traced or tapped,
  including reverse selections. Clear or Escape removes it and returns focus to
  the grid. The same control can dismiss a requested hint. A non-straight trace
  explains the row/column/diagonal rule.
- A wider, bounded-padding picker reflows at enlarged text sizes. Changes are
  confined to `src/games/wordSearch/ui/` and the existing browser runner.

Grid proportions, touch/pointer capture, tap endpoints, keyboard navigation,
puzzles/generation, matching, the four-second Hint, save format and ordinary/
Daily/weekly progression identities are preserved. No new theme, puzzle, account,
reward or assistance engine was added.

[Evidence](evidence/word-search-polish-20261215/) contains two fresh baseline views
and three inspected final captures: desktop found words, dark phone checklist and
theme picker. The enlarged-text picker check exposed font-scaled dialog padding;
the scoped width/padding correction passes the final run.

Proportionate validation passes six existing Word Search unit tests, focused lint,
production build including TypeScript, 55-document SEO and all eight permanent
Solitaire groups without new captures. `test:puzzles -- --word-search-only` passes
12 measured layouts, all eight actual mouse tracing directions with the correct
letter readout, reversed touch tracing, cancellation/outside release, tap and
keyboard endpoints, Clear/focus return, theme-picker cancellation/reflow, exact
session reload, overlapping words, genuine completion recorded once and real
production-worker offline play/resume. No runtime exceptions. The full unit suite
and unrelated game browser suites were not repeated.

The reviewed build is isolated in `node_modules/.tmp/word-search-polish-dist` and
served at port 5188. Local only: no commit, push, hosted change or publication.
Physical phone/zoom/assistive-technology and human-game review remain owner
acceptance tasks. Next game: Fifteen Puzzle.

## Fifteen Puzzle: ready for owner review

15 December: continued on the owner's explicit Fifteen Puzzle request.

- Legal neighbouring tiles have gentle highlights and arrows pointing toward the
  gap. Eligibility comes from the existing engine helper; the arrows do not
  recommend a solution or execute moves.
- A recessed target mark makes the empty square clearer. Walnut tray dimensions,
  ivory number pieces and the existing slide animation are retained.
- A collapsible Goal layout shows the canonical 1–15 arrangement and final gap,
  using the engine's solved state. Opening it does not change the live puzzle.
- Move feedback names the tile and its destination instead of repeating only
  the move counter. Existing keyboard focus follows the sliding tile.

New styling lives in `src/games/fifteen/ui/fifteen-polish.css`. Rules, shuffle,
solvability, saves, counts, difficulty, Daily/weekly identities and progression
are unchanged. The goal reference is transient UI, with no new preference/store.

[Evidence](evidence/fifteen-polish-20261215/) contains two fresh baseline captures
and three inspected final views: phone slide cues, expanded goal reference and
dark desktop. Five existing Fifteen unit tests, focused lint, production build
including TypeScript, 55-document SEO and eight permanent Solitaire groups pass.

The existing remaining-game runner now offers `--fifteen-only`. Its focused run
passes 14 layouts across both themes, 320–1280px and landscape, large pieces,
enlarged text, contrast and modal focus. Native input verifies illegal-move
feedback, arrow direction, exact goal/save independence, keyboard/Enter movement
and focus, exact-session resume, safe new-puzzle cancellation, real completion
recorded once, animation suppression under both reduced-motion mechanisms, and
production-worker offline reopening/slide/save. No runtime exceptions. The full
unit suite and unrelated game browser suites were not repeated.

The reviewed build is isolated in `node_modules/.tmp/fifteen-polish-dist` and
served at port 5188. Local only: no commit, push, hosted change or publication.
Physical devices, real zoom, assistive technology and human-game acceptance remain
owner review tasks. Next game: Noughts & Crosses.

## Noughts & Crosses: ready for owner review

15 December: continued on the owner's explicit Noughts & Crosses request.

- Player cards identify Crosses/Noughts and You/Computer, with a clear active-turn
  border and indicator. The mode controls have a more deliberate segmented frame.
- Empty playable squares preview the next mark on mouse hover or keyboard focus.
  Previewing leaves all nine squares empty until a move is actually played.
- A gold inset edge identifies the latest human or computer move. Rematching
  clears it; winning squares retain their established winning treatment.
- The completion dialog includes the actual final board, with winning squares
  marked, so the result remains inspectable through the dialog backdrop.
- The existing mark geometry is reused consistently for the board, turn cue,
  player cards and result preview.

New styling lives in `src/games/noughtsCrosses/ui/noughts-polish.css`. The accepted
square board, keyboard navigation, two-player mode, Easy/Standard computer engines,
turn locks, confirmation flow, audio and result recording are retained. Rounds
keep their existing session-only behaviour; no save store or preference was added.

[Evidence](evidence/noughts-polish-20261215/) contains two fresh baseline captures
and three inspected final views: phone two-player round, winning recap and dark
computer game. Seven existing engine tests, focused lint, production build
including TypeScript, 55-document SEO and all eight permanent Solitaire groups
pass. The existing browser runner's `--noughts-only` run passes 14 layouts across
both themes, phone/tablet/desktop/landscape, enlarged text/marks, contrast and
modal focus. Native input verifies noncommitting focus previews, the last-move
marker, a genuine win/three-square recap, draw, clean rematch, full rounds against
both computer difficulties and real production-worker offline play. No runtime
exceptions. The full unit suite and unrelated browser suites were not repeated.

The reviewed build is isolated in `node_modules/.tmp/noughts-polish-dist` and
served at port 5188. Local only: no commit, push, hosted change or publication.
Physical devices, assistive technology and human-game review remain owner
acceptance tasks. Flags Quiz follows below.

## Flags Quiz: ready for owner review

- The setup opens with a small fan of authentic flags and illustrated Classic,
  Practice and Reverse choices. The main Start action spans the setup width.
- Ten numbered stops make round progress inspectable. Completed stops receive
  checks; Practice advances only when a flag is learned, including after retries.
- Answer cards give the correct choice a stronger border and a filled check.
  Existing selected/incorrect labels, answer locks and learning notes remain.
- Results show all ten flags with their country names: the actual round in
  Classic/Reverse, or the ten learned flags in Practice. Nepal and other unusual
  flag shapes retain their original proportions.
- Reverse now correctly says to choose the flag that matches the country.
  Its answer options remain anonymous before answering.

Styling is scoped to `src/games/flags/ui/flags-polish.css`. No country facts,
flag artwork, quiz rules, region pools, retry queue, audio, focus progression,
completion recording or session-only behaviour changed. Existing memory hooks
and their answer-only reveal are retained.

[Evidence](evidence/flags-polish-20261215/) preserves two baseline captures and
the browser checks. Selected final views are `flags-setup-phone.png`,
`final-interactions/flags-completion.png` and
`final-interactions/flags-reverse-phone.png`; these were visually inspected.
An initial result capture includes the existing achievement notice; the final
result capture dismisses it so the complete recap can be inspected.

All 32 existing Flags unit tests, focused lint, isolated production build including
TypeScript, 55-document SEO checks and all eight permanent Solitaire regression
groups pass. The existing browser runner now supports `--flags-only` and passes
38 layouts covering both themes, all modes, phone/tablet/desktop/landscape,
enlarged text, high contrast, forced colours, targets and focus. Native input
verifies every region, full Classic/Reverse rounds, a genuine Practice miss/retry,
answer locks, focus return, named recap images, clean replay and production-worker
offline play. A final interaction-only run verifies the unobstructed recap and
dark Reverse view. No runtime exceptions. Unrelated full suites were not repeated.

The reviewed build is `node_modules/.tmp/flags-polish-dist`, served locally at
port 5188. All nine games now have a first polish pass. No commit, push, hosted
change or publication. Physical-device, assistive-technology and owner play
acceptance remain open.
