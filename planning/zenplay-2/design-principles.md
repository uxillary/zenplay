# ZenPlay design principles

## Visual first — permanent guidance, 11 December 2026

Show the game, object or accomplishment before explaining it. Prefer recognition through artwork, familiar materials and a clear visual hierarchy. A browse item normally needs **artwork, a concise name, its state and one next action**. Keep progress truthful and compact. Full requirements, dates and context belong in selected details or contextual Help, not repeated beneath every object.

Keep Home led by Continue, favourites and the game library. Daily play and personal collections use compact, recognisable entries; do not give each feature an oversized promotional section. Use actual game/reward previews and genuine recorded activity. No decorative charts, invented history or fictional completed art packs.

Concise does not mean smaller type or ambiguous icons. Retain clear action labels, visible state text alongside shape/colour, accessible names, keyboard/focus behaviour, at least 44px targets, high contrast, reduced motion and enlarged-text reflow. Never hide essential instructions or errors. Longer explanations stay available through ordinary, keyboard-accessible disclosures. Dedicated game guides and their useful SEO content remain available to all players; no text is hidden solely for crawlers.

Apply this guidance to future milestones and polish. Measure default visible copy and compare representative views when useful; don’t chase a word-count target at the expense of understanding or accessibility.

## The game is the product

Lead with a recognisable board, a comfortable action and a clear next move. Administrative controls should support play. Keep optional profiles, support and installation outside the primary playing rhythm. Games work immediately without accounts.

## Familiar objects, considered materials

Cards look like cards; tiles read as layered objects; puzzle grids have strong logical boundaries. Use depth, texture and movement to explain interaction. Decorative artwork belongs around the working area, with quiet surfaces behind symbols. Reuse a consistent light direction, corner language, spacing scale and icon grammar.

## Accessibility is part of comfort

Keep text resizing, high contrast, reduced motion, handedness, Simple Mode, keyboard and spoken labels. Plan primary controls for at least 44 × 44 CSS pixels, preferably 48px, with separation. Inspect exposed hit areas of overlapping pieces, not just element dimensions. Small board geometry needs magnification/alternate entry; shrinking the whole board is not a solution. Preserve browser zoom and scrolling when needed.

Normal text targets at least 4.5:1 contrast, large text 3:1, and essential graphical states 3:1. Use shape, outline, label or position as well as colour. Validate these in the selected production palette rather than assuming a theme passes.

## One shell, game-specific geometry

Share navigation, Help, preferences, dialogs, save/offline feedback and completion structure. Each board owns its layout. Desktop should feel intentionally composed, not stretched; phones should put frequent actions within comfortable reach. Large settings and long boards may scroll without concealing dismissal or core actions.

## Feedback should feel immediate and forgiving

Show selection on input, acknowledge successful moves, explain an invalid action without scolding, and allow cancellation. Aim for visible acknowledgement within 100ms on agreed reference hardware; measure rather than promise it. Trial subtle 120–220ms movement, with immediate equivalent state changes under reduced motion. Audio never carries essential information and remains user-controlled.

## A good finish is enough

Celebrate completion with a brief, dismissible moment and clear Play Again/Return choices. No forced sharing, purchase interruption or automatic next game. Hints and Undo stay unlimited. No streak loss, energy, scarcity, paid advantage or recovery charges. Daily content stays available; days away do not remove progress.

## Continuity earns trust

Resume the exact hand or puzzle. Preserve existing game IDs, settings, local statistics and database readers. Theme changes cannot reset a game. Offline status must be accurate, and updates must wait for player consent. Never imply optional accounts currently synchronise game data.

## Search content has its own place

Retain concise accessible Help in the game, with fuller original guides on separate editorial pages. Keep stable canonical Play URLs. Do not restore SEO paragraphs under the board or serve different hidden content to crawlers.

## Shared design-system contract

ZP03 should specify semantic colour/surface tokens; display/control/game typography; spacing and target sizes; labelled icon controls; pressed/selected/disabled/hint/error states; focus rings; dialog isolation; responsive game frame; action rail; settings sections; save notices; completion card; reduced-motion rules. Each component needs a small number of intentional variants, not per-game copies.

Acceptance combines automated regressions, screenshot/geometry review, physical devices and task-based sessions with everyday players and older adults. Suggested formative sample: 6–8 participants across device/dexterity needs, with informed consent. Observe start, resume, undo, change display, recover from error and finish; record assistance and confusion. This is a proposal, not research already performed.
