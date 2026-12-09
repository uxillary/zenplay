# Game-by-game assessment

9 December 2026. These are expert experience findings, not results from representative player testing. Priority means impact on ZenPlay 2.0, not a claim that an engine is broken. [Browse all screenshots](gallery.html).

## Evidence matrix

Fresh local production build, real Edge, CSS viewports **320 × 700, 360 × 800, 390 × 844, 768 × 1024, 1440 × 1000**. All eight games and Home have a viewport screenshot at every size. Flags has both setup and active-question captures. Utilities, Help, preferences, selected/hinted states and sample completions add depth. Full-page captures preserve content below the fold.

Exact board and target rectangles are in [audit.json](evidence/audit.json). No physical-device comfort, native installation, screen-reader speech or long-term engagement is claimed. Mouse/touch event emulation establishes response to input, not usability for an older person's hand.

| Game | Strong foundation | Principal shortfall | Priority |
| --- | --- | --- | --- |
| Solitaire | Recognisable green table, legible simplified faces, tap/drag, Undo, hints, saved sessions | Uneven screen use, visual finish and completion experience; mobile stack readability remains delicate | P1 flagship |
| Sudoku | Clear conventional grid, notes, undo, hints, difficulty, save | Phone clipping, distant keypad, small content library and unvalidated difficulty quality | P1 comfort |
| Mahjong | Familiar Turtle, layered tile art, free/blocked labels, pair hints/Undo | Phone tiles too small, edges clipped, desktop scaling extremes | P1 comfort |
| Pairs | Clear rules, generous cards, turn feedback, board sizes | Oversized/tall board, generic backs and limited thematic delight | P2 |
| Word Search | Paper metaphor, endpoint taps or drag, themes, hints | Targets below board, narrow touch cells, short fixed content catalogue | P2 |
| Fifteen Puzzle | Most cohesive tactile board, clear tile values, local save | Surrounding shell is generic; limited assistance, milestone feedback and variety | P2 |
| Noughts & Crosses | Immediate recognition, large targets, computer/two-player modes | Very plain board, sparse round finish and weak series/replay invitation | P2 |
| Flags Quiz | Real vector flags, regions, practice/reverse, learning feedback | Form-heavy setup, disconnected identity, little persistent mastery | P2 |

## Solitaire

At 390px the felt begins at y=51 and fills about 756px vertically. The initial deal occupies the upper portion, leaving a broad empty field, while New Game/Undo/Hint/Menu sit above the cards. At desktop the table stops at 900px wide and 536px high in a much larger dark workspace. This is functional geometry rather than a composed games table. The current generated app icon and court artwork give the game recognisability worth retaining.

The seven-column phone constraint is real. Large centre suits help identify exposed cards, but court detail and covered corner labels need a purpose-designed phone treatment. Enlarging everything can introduce horizontal pile scrolling; do not call that automatically accessible or automatically unacceptable. Offer a clear large-piece interaction and verify it with users.

Observed: touch stock changed 24 to 23; Undo restored 24. Hint, Help, display dialog, Menu and Appearance opened. Existing acceptance additionally exercised touch stack drag, mouse drag and Undo, long piles, handedness preferences and saved sessions. The two-step tap path must remain first-class alongside drag.

Reward: completion detection, auto-finish where safe, statistics and replay are present in source. ZP01 did not manually solve a whole random hand. No claim is made that random deals are guaranteed solvable. Add a curated solvable mode only after validation, and make an exhausted hand feel like a reasonable stopping point rather than failure.

Acceptance focus: complete opening, middle and long-tableau states at all widths; distinguish selectable from selected and valid from invalid destinations; immediate selection feedback; robust scroll-versus-drag; familiar courts with a readable phone face; optional timer; restrained, dismissible completion; resume the exact hand after Help, reload, offline and accepted update.

Evidence: [320](evidence/solitaire-320.png), [390](evidence/solitaire-390.png), [desktop](evidence/solitaire-1440.png), [hint](evidence/solitaire-hint-390.png), [appearance](evidence/solitaire-appearance-390.png).

## Sudoku

The phone grid is visibly cropped, despite no document-level overflow. At 320px it is 336px wide at x=-8; at 390px it is 406px wide at x=-8. The first cell starts at x=-5 and the right edge also extends outside the viewport. Toolbar/difficulty text and the selected-cell line share the same clipping problem. Treat this as a defect to fix in an authorized later milestone, not a stylistic preference.

At 390px the keypad begins around y=636, stretches to y=820 and leaves Notes/Erase/mistake controls below the 844px viewport. At tablet the grid is 640px square and the keypad starts around y=882. Users must travel or scroll between board and entry. Desktop side-by-side controls are a better relationship, though the keypad consumes a very wide area.

Observed: selected an empty cell, entered 1 and saw an explicit mistake label, undid it, enabled notes and entered note 2. No mistake penalty or purchase is involved. Keyboard grid behaviour and stored progress passed the existing browser acceptance.

Replay quality is a material product limit: there are six bundled puzzles, two per difficulty, transformed from one base puzzle/solution; difficulty is assigned chiefly by clue count. Uniqueness validation is useful but does not establish a satisfying, technique-graded solving experience. A polished daily Sudoku requires a broader curated library and human-readable hint explanations.

Acceptance focus: all edges visible, stable selection, compact reachable entry with targets suited to dexterity needs, larger-entry alternative, given/entered/notes/error differentiation beyond colour, technique-graded puzzles with unique solutions, no accidental replacement of current progress.

Evidence: [320](evidence/sudoku-320.png), [390 full page](evidence/sudoku-390-full.png), [tablet](evidence/sudoku-768.png), [desktop](evidence/sudoku-1440.png), [notes](evidence/sudoku-notes-390-full.png). Source: [puzzle library](../../src/games/sudoku/model/puzzles.ts).

## Mahjong Solitaire

The desktop board makes a strong recognisable visual impression, but simple proportional scaling makes the phone version uncomfortable. At 320px a representative tile is about **17 × 22px**; at 390px about **21 × 27px**. Its 394px board begins at x=-2 in a 390px viewport, and the outer tile silhouettes are cropped. At tablet a representative tile is about 36 × 46px. Layer overlap further reduces exposed hit area. The desktop tile is about 67 × 84px and the board occupies most of the screen. The collection needs an explicit mobile Mahjong strategy.

Observed: selected a free tile and requested a hint. In an independent disposable session, matched two free Five Circles, reducing 144 tiles to 142, and Undo restored 144. Blocked/free tile names and keyboard navigation are existing strengths.

The engine's earned `freeHints` counter is confusing product language: the first-pair hint still works when the counter is zero. It is not a paid-hint gate. Remove scarcity-like wording later or give the earned moment a different cosmetic meaning; hints must remain unlimited. No whole Turtle clear was manually completed in ZP01.

Acceptance focus: prototype magnified/pannable board plus orientation/overview, or an explicitly optional smaller phone layout, before choosing a solution. Never silently change the saved Turtle layout to fit. Free, selected, blocked and hinted layers must be clear with high contrast and labels; overlap cannot make intended targets unreachable. Verify reliable pan/selection cancellation and Undo on physical phones.

Evidence: [320](evidence/mahjong-320.png), [390](evidence/mahjong-390.png), [tablet](evidence/mahjong-768.png), [desktop](evidence/mahjong-1440.png), [hint](evidence/mahjong-hint-390.png).

## Pairs

Generous card targets are a real strength: about 113 × 142px at 390px. The Easy board is 609px high starting at y=182, while the same 12 cards become approximately 202 × 252px on desktop. Scaling is not tied to an intentional comfortable play area. At 320 × 700 even the Easy board/status extends below the fold; larger board sizes need an explicit separate review rather than assuming the Easy capture represents them.

The illustrated faces are clearer than the repetitive question-mark backs suggest. The layered green backs, cream border and paper/wood surface are tactile, but not closely related to other games' art. Observed a touch reveal; the card's accessible name changed from hidden to heart. Source supplies a 2.2-second mismatch viewing period, hints and completion. A full Pairs win was not manually completed here.

Acceptance focus: smaller landscape card proportions or a deliberate 4 × 3 layout when comfortable; preserve large-card mode, no auto-advancing while players inspect a mismatch, recognisable themed face sets, a clear matched state and warm completion. Review all board sizes and interruption/restoration mid-pair. Reward remembering a match, not speed.

Evidence: [320](evidence/pairs-320.png), [390](evidence/pairs-390.png), [desktop](evidence/pairs-1440.png), [revealed](evidence/pairs-revealed-390.png).

## Word Search

The printed-paper metaphor is familiar and usable. At 390px the letters are about 43px square, but at 320px only 35px; dexterity is a concern even when the text itself remains readable. At 320px the word list begins at y=590 and extends below the 700px viewport. At tablet it begins near y=882 and also extends below the fold. Desktop uses the side list, but separates it from the grid with considerable empty space.

Observed touch endpoints and a hint, then independently found RABBIT using the actual bundled endpoints; it received a check and a found label. The two-tap alternative is valuable and must remain alongside drag/keyboard.

Twelve fixed puzzles span six themes, two per theme. The deterministic placement system is useful, but this catalogue alone will not sustain daily discovery. Add edited thematic packs and avoid repetitive variants pretending to be original puzzles.

Acceptance focus: keep remaining words near the working area, give a compact always-reachable list without hiding the grid, distinguish found/selected/hinted cells beyond colour, allow drag cancellation, and provide a large-letter alternative. Keep themes and difficulty understandable.

Evidence: [320](evidence/word-search-320.png), [390](evidence/word-search-390.png), [tablet](evidence/word-search-768.png), [found word](evidence/word-search-found-390.png). Source: [puzzle library](../../src/games/wordSearch/model/puzzles.ts).

## Fifteen Puzzle

The wooden frame, cream tiles, depth and bold numbers are among the collection's strongest existing material treatments. Targets are about 85px square at 390px. The board is compact and centred on desktop, surrounded by large dark empty areas and generic shell controls. It already points toward a tactile product, but has little atmosphere around it.

Observed a legal adjacent slide and a changed arrangement in the deeper audit. The first smoke script tapped a non-adjacent tile: it correctly did nothing. Both records remain in evidence; only the deeper capture supports the successful slide. There is no Undo control in the current screen. Future assistance could reduce frustration without solving the entire puzzle for the player, but adding it requires engine/history decisions rather than a skin-only claim.

Acceptance focus: readable tile motion and a reduced-motion equivalent, a clear empty slot, useful illegal-move feedback, solvable generation retained, difficulty that means something to players, optional assistance and a satisfying finish. Avoid mandatory move/time targets.

Evidence: [390](evidence/fifteen-390.png), [desktop](evidence/fifteen-1440.png), [legal move](evidence/fifteen-legal-slide-390.png).

## Noughts & Crosses

Immediately recognisable, with about 119px-square cells at 390px. Two Players and Play Computer are clear; computer difficulty is available. The grid is a plain off-white square with dark lines. It lacks the personality or tactile quality promised by the icon. Desktop has a small central board but widely separated status/new-round controls.

Observed a complete local two-player round: five moves produced a Crosses win and a completion dialog with Play Again. This is a sound short-session loop. It does not need a large progression system to become more enjoyable.

Acceptance focus: expressive but clear marks, pleasing placement and line completion, a consistent round/series summary, a low-friction rematch and intelligible computer difficulty. Keep pass-and-play obvious. Don't introduce accounts or competitive rankings to justify replay.

Evidence: [390](evidence/noughts-crosses-390.png), [desktop](evidence/noughts-crosses-1440.png), [round won](evidence/noughts-win-390.png).

## Flags Quiz

The source provides 195 mapped country flags, regions, classic/practice/reverse modes and a researched learning-hook library. Real self-contained SVG flags preserve recognisability. Setup is a form stack occupying roughly 632px at 390px; desktop reduces this to a small form in a large dark field. Active questions are stronger: a large flag, readable prompt and 52px-high answer rows. At 320px long names and feedback may require scrolling, so the Next action must remain discoverable.

Observed a ten-question round through results; the recorded score is a random test outcome, not a player baseline. Individual question, answer and learning feedback captures are preserved. No shared persistent learning mastery is established by this session. Source/provenance work and the explicit Afghanistan flag decision must remain intact; flag currency is a content responsibility.

Acceptance focus: remember chosen setup without an account, a one-tap repeat of the last mode, strong question/answer transition, optional explanation with clear Next, forgiving practice and useful local progress by region. Use original illustrations around the flags, never redraw official flags through an image generator.

Evidence: [setup](evidence/flags-390.png), [question](evidence/flags-question-390.png), [feedback](evidence/flags-feedback-390-full.png), [results](evidence/flags-results-390.png).

## What makes the collection feel like a generic web application

Shared green/grey form buttons are reused without a game-specific interaction hierarchy. Home leads with administrative Profile/Settings/Install controls. Per-game geometry scales independently, with large empty regions in some games and overfilled boards in others. Completion uses ordinary dialogs rather than a coherent finish ritual. Icons, cards, tiles and progress concepts do not yet form a recognisable visual family.

The response is not to remove accessibility or label everything with icons. It is to design the materials, placement, feedback and content around real play, while retaining meaningful labels, preferences, local saves and immediate entry. Evaluate this with casual players and older adults before claiming consumer-grade success.
