# Solitaire visual design contract

This is a recovery constraint, not a new design direction. The owner-approved mobile
composition in M19G.1, M19G.2 and M19I must survive later visual-polish milestones.
Changes to these defaults or composition require explicit owner visual approval.

## Sources of truth

- [M19G](M19G_SIMPLIFIED_CARD_FACES.md), [M19G.1](M19G1_MOBILE_CARD_IMPLEMENTATION.md),
  [M19G.2](M19G2_CORNER_SUIT_AND_COURT_FRAMING.md), [M19H](M19H_TOUCH_DRAG_DROP.md),
  [M19I](M19I_SOLITAIRE_MOBILE_ACCEPTANCE.md).
- Historical implementation: `d1ca8a7` (M19G.2) and `e702417` (M19I).
- [320px prototype](M19G1_MOBILE_CARD_PROTOTYPE_APPROVAL_320.png),
  [390px prototype](M19G1_MOBILE_CARD_PROTOTYPE_APPROVAL_390.png),
  [320px court comparison](M19G2_CARD_COMPARISON_320.png),
  [390px court comparison](M19G2_CARD_COMPARISON_390.png).
- Live-game baseline: [new 320](M19I_evidence/new-320.png),
  [new 390](M19I_evidence/new-390.png), [long stack](M19I_evidence/long-390.png),
  [all Classic courts](M19I_evidence/courts-simplified-classic-390.png).

## Composition

**Default: Simplified, Classic collection, standard print.** A–10 have exactly one
upper-left index: a large bold rank and a smaller suit directly underneath, with
the original solid SVG silhouettes. The suit is .86em relative to the index font,
with a 2px margin above it. A single large suit occupies a 70% square anchored 2px
from the lower-right. The index background is transparent. There is no bottom
index, repeated rank, extra small suit or multi-pip arrangement.

Classic J/Q/K retain the English-pattern source assets and approved B Portrait
geometry: left 24%, top 32%, width 74%, height 65%; SVG viewBox `70 0 280 345`;
source image `360 × 540`. Preserve aspect ratio. Fitted source-index masks run
from x70 to spades128/hearts112/diamonds122/clubs118, y0–145. Retain one clear
upper-left rank/suit with minimal fitted white backing. No bottom index, source
index fragments or additional visible suit over the portrait in normal mode.

Heritage is an independent art-only collection: contain its supplied portrait
without stretching, keep live indices, and fall back to the Classic crop per
missing/failed court. Never apply its framing changes to Classic.

**Traditional stays selectable**, including complete multi-pip A–10 and two-index
uncovered cards. Large Print and High Contrast remain independent options.
High Contrast may replace a hidden court illustration with one large vector suit;
that fallback must remain hidden in normal Simplified mode.

## Mobile layout and interaction

Preserve the 1:1.4 frame and seven-column fit at normal zoom. M19I measured
41.36 × 57.92px at 320 and 51.30 × 71.81px at 390. Use at least that readable
width where possible; decorative margins must not reduce the cards. Safe-area
insets may consume width on real devices and require owner testing.

Simplified indices remain vertical in covered cards. Never shrink their rank or
suit to squeeze stacks. The complete index must remain exposed in long piles;
allow vertical page scrolling. Adaptive spacing is permitted above this minimum.
Traditional may keep its optional compact horizontal covered index. Drag previews
must reproduce face mode, collection, covered state, print size, border, backing,
suit and portrait geometry; separate drag elevation is permitted.

Keep touch/mouse drag, tap-to-move, Undo, Hint, persistence, stable stacking,
scrollbar stability, navigation, bottom action rail, table materials, offline
support, rules, SEO routes, rewards, equipment and progression.

## Preferences and migration

Fresh, missing and invalid face settings resolve to Simplified. Preserve explicit
Traditional. ZP05A.1 stored no selection provenance: its accidental default cannot
be reliably distinguished from an intentional choice. Do not overwrite it.
Appearance must offer a clear recommended Simplified control that changes only
`solitaireCardFaces`, without clearing cosmetics, equipment or saved progress.
Selecting/equipping a collection, back or table must never force face mode.

## Required verification before visual acceptance

Run `npm run test:solitaire-design`, the full test suite, typecheck, lint,
production build, SEO, artwork, offline and all-eight-game browser checks. The
design runner adapts M19I's complete 52-card fixtures/native CDP gestures using
the current isolated Edge infrastructure; it never writes into the historical
M19I evidence. Compare actual renders at 320/360/390/430/tablet/desktop, including
all twelve courts, long stacks, both collections, Large Print, High Contrast,
Traditional and dragging. Structural tests alone do not establish visual approval.

Retain before/after evidence and a recovery report. Stop for owner visual approval;
physical Android/installed PWA, actual zoom, touch comfort, screen reader and a
human game remain device acceptance tasks. Do not commit, push, merge or deploy
as part of this recovery without a subsequent owner instruction.
