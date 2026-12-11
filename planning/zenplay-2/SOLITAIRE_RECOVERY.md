# Solitaire mobile design regression recovery

11 December 2026. **Implemented locally; owner visual approval pending.** This is
a recovery of the approved M19G.2/M19I composition, with the current ZenPlay 2
shell retained. No commit, push, merge, publication or deployment is authorised
by this delivery. Physical-device acceptance remains open.

## Review the actual game

Open the [visual review gallery](evidence/solitaire-recovery/index.html). Every
panel is an actual browser screenshot. The labelled comparison sheets preserve
the source pixels, placing M19I, the branch before recovery, and the recovered
game side by side:

- [New game, 320px](evidence/solitaire-recovery/comparison-new-320.png).
- [New game, 390px](evidence/solitaire-recovery/comparison-new-390.png).
- [Long stack, 390px](evidence/solitaire-recovery/comparison-long-390.png).
- [All twelve Classic courts, 390px](evidence/solitaire-recovery/comparison-courts-390.png).
- Actual fresh defaults: [before, Traditional](evidence/solitaire-recovery/before/fresh-default-390.png)
  and [after, Simplified](evidence/solitaire-recovery/after/fresh-default-390.png).
- Recommended face-only recovery in Appearance: [320px](evidence/solitaire-recovery/after/recommended-appearance-320.png)
  and [390px](evidence/solitaire-recovery/after/recommended-appearance-390.png).

The new deals differ because the production deal function uses randomness. The
long-stack and court comparisons use the same M19I fixture composition, retaining
all 52 unique cards. As in M19I, the court showcase uses foundations as visual
display positions rather than a legal playable endgame. No screenshot is a mockup
or a newly generated illustration. The historical M19I PNGs are unchanged.

## Historical investigation

Read M19G, M19G.1, M19G.2, M19H and M19I in full, and inspected both approved
prototype PNGs, both M19G.2 comparison sheets and all four requested M19I gameplay
captures. Implementation references:

| Commit | Relevant evidence |
| --- | --- |
| `44c77df` | Original Simplified face preference and vector composition |
| `49d3526` | M19G.1 one-index/lower-right suit and B Portrait implementation |
| `d1ca8a7` | M19G.2 .86em corner suit, `70 0 280 345` crop and fitted masks |
| `e702417` | M19I mobile acceptance, portal accessibility and drag styling |
| `ff0334e` | Optional Heritage integration and ZP05A.1 changes, including the Traditional fresh default, 1:1.5 frame and horizontal covered indices |
| `78a8781` | Starting branch HEAD; visual-first progression delivery retained |

The solid suit paths and original English-pattern files have no artwork changes
relative to the historical implementation. Classic still had the correct crop
and masks. Recovery preserves them rather than replacing source illustrations.

## Exact findings and scoped changes

| Finding | Recovery |
| --- | --- |
| Fresh profiles defaulted to Traditional | Default is Simplified again; missing/invalid settings also resolve to Simplified |
| Mobile widths were 40.39px at 320 and 49.70px at 390; decorative side padding consumed card width | Use 5.5px minimum mobile gutters, respecting safe areas; recover at least M19I's card width |
| Frame changed from 1:1.4 to 1:1.5 | Restore 1:1.4 for gameplay and appearance samples; retain larger modern desktop cards |
| Covered indices were horizontal, with rank reduced to 15px at narrow widths and suit .72em | Restore the same bold vertical index on every Simplified card, suit .86em with 2px separation; retain compact treatment only for optional Traditional |
| Adaptive pile spacing could conceal the full restored vertical index | Keep adaptive spacing with a minimum based on rank + suit height, including Large Print; long piles scroll vertically |
| Drag cards omitted covered state, so Traditional source/preview indices differed | Carry each dragged card's covered state; compare all 13 source/preview cards with M19I's .02px rounding tolerance |
| High Contrast portal cards had a different border width | Apply the board's 3px border and white face in the portal |
| Deck-choice miniatures always showed Traditional | Miniatures now follow the selected face preference, independently of collection |
| No targeted recovery action for affected saved Traditional profiles | Add **Use recommended Simplified faces**; it changes only the face preference |
| 320px title wrapped awkwardly | Keep title readable; Help retains its labelled 44px icon control; action labels can wrap at enlarged text sizes |
| High Contrast's generic white panel sat behind pale Solitaire navigation | Keep the Solitaire panel transparent over its solid table environment; navigation is readable again |

Numbered cards retain exactly one upper-left rank/suit index and one large
lower-right suit, transparent index backing, no bottom index and no multi-pips.
Classic courts retain the B Portrait window, fitted suit-specific source masks
and minimal white index backing. No additional suit is visible over a normal
Simplified court. The existing hidden vector alternative appears only when High
Contrast hides the portrait. Heritage retains its independent contained art-only
framing and per-card Classic fallback.

The horizontal covered treatment was rejected for Simplified after comparing the
before and recovered long-stack renders: it changes the approved index shape and
reduces its rank/suit. Vertical spacing increases where needed so the complete
index remains readable. The [full stack](evidence/solitaire-recovery/after/long-full-390.png)
and [scrolled bottom](evidence/solitaire-recovery/after/long-bottom-390.png) demonstrate
that the final card remains reachable above the retained bottom action rail.

## Mobile measurements

Real headless Edge 158, CSS viewport sizes, device scale factor 1, normal layout
zoom. These are browser results, not measurements from a physical phone.

| Viewport | Before width × height | Recovered width × height | Result |
| --- | --- | --- | --- |
| 320 | 40.39 × 60.59 | 41.39 × 57.95 | Seven columns fit |
| 360 | 45.42 × 68.14 | 47.11 × 65.95 | Seven columns fit |
| 390 | 49.70 × 74.56 | 51.39 × 71.95 | Seven columns fit |
| 430 | 55.20 × 82.81 | 56.97 × 79.77 | Seven columns fit |
| 768 tablet | 91.34 × 137.02 | 91.34 × 127.88 | Seven columns fit |
| 1280 desktop | 116.00 × 174.00 | 116.00 × 162.39 | Seven columns fit |

M19I reference: 41.36 × 57.92 at 320; 51.30 × 71.81 at 390. The recovered
mobile widths meet or exceed these without returning to the old screen layout.
Raw [before measurements](evidence/solitaire-recovery/before/results.json) and
[after measurements](evidence/solitaire-recovery/after/results.json) are retained.

## Settings and newer functionality

Settings schema version remains 6. ZP05A.1 serialized the default Traditional
value exactly like a player-selected Traditional value; no selection provenance
or reliable distinguishing marker exists. **No stored Traditional value is
silently migrated.** The recommended control leaves collection, table, card back,
print, contrast, equipment and saved game intact. The broad reset retains its
existing deliberate semantics; players can now restore just the face composition.

Rules, saved-game/statistics schemas, progression, entitlements, reward ownership,
equipment, offline policy, SEO routes and artwork sources were not changed.
Classic/Heritage remain free and independent of faces. The current navigation,
menus, richer table materials, bottom action rail, mouse/touch dragging,
tap-to-move and adaptive stack infrastructure remain. The production reward
runner now checks both face modes through real equipment and collection UI.

## Permanent regression protection

- [Solitaire design contract](../../context/SOLITAIRE_DESIGN_CONTRACT.md), linked
  from [repository agent instructions](../../AGENTS.md) and [roadmap](roadmap.md).
- `npm run test:solitaire-design`: adapts M19I's complete save fixtures and native
  CDP gestures to the current disposable-profile browser helper. Checks the actual
  fresh default, structural/computed composition, all courts, .86em suit, exposed
  indices, transparent backing, hidden contrast alternative, matching previews,
  native touch/mouse move/Undo/cancel, recommended preference-only change and fit.
- Existing SSR card tests protect the Classic viewBox/masks and one-index shape;
  settings tests protect fresh defaults and explicit Traditional persistence.
- `node scripts/verify-solitaire-recovery.mjs` runs the full requested matrix and
  saves fresh logs/results while restoring historical evidence bytes. The older
  Heritage runner's 1:1.5 assertion is updated to the recovered ratio; its stale
  pre-ZP07E victory copy assertion now expects the retained **Hand won.** title.
- `node scripts/render-solitaire-recovery-comparisons.mjs` rebuilds the labelled
  comparison sheets and browsable gallery from real captures.

The full runs exposed pre-existing test-infrastructure assumptions from earlier
milestones: the old victory title, Home's removed empty-state text, Daily's old
Resume copy, the cabinet's former direct-child artwork wrapper, and an assumption
that achievement art always used inline SVG. The checks now use current controls
and markup. Older gameplay runners also dismiss real earned reward notices before
clicking the header/round controls they can cover, and wait for Fifteen's queued
save before a forced full-page reload. These are runner updates; no unrelated game,
Daily, cabinet, Home or reward production behaviour was rolled back. Initial and
intermediate failure logs are retained alongside the final results.

## Verification results

**All 23 checks pass.** The [machine-readable final matrix](evidence/solitaire-recovery/verification/results.json) contains individual exit codes and timestamps. Initial/intermediate failure logs are retained; all issues found during these runs were addressed and the affected checks rerun.

### Full test suite

**280 passed, 0 failed, 0 skipped.** Settings and card rendering assertions cover the restored default, explicit Traditional persistence, one-index Simplified composition, approved Classic crop/masks and hidden contrast alternative.

### Typecheck, lint and production build

All pass. The production build also runs the project-reference TypeScript build and generates the PWA worker (351 precached entries). The existing Browserslist age advisory and Node module-registration deprecation are non-blocking; raw logs retain them.

### SEO and artwork

SEO build validation, production SEO browser checks, all-game identities and all three artwork suites pass. Original Classic suit paths and court source assets remain unchanged.

### Rendered mobile and drag checks

The permanent design runner passes at 320/360/390/430/768/1280, with all twelve courts in Classic/Heritage and both print sizes, Traditional, High Contrast, full-deck long stacks, native touch/mouse drag/Undo/cancel and matched preview geometry. Opening the menu preserves card widths/column positions. The face-only recommendation is exercised through the UI and preserves the exact hand and other appearance preferences. The separate production Solitaire suite passes enlarged text through 400%, landscape, auto-finish and current victory UI.

### Offline and all-eight-game regression

Production-worker checks pass for Home, all eight games, eight utilities and known aliases/query routes. The all-game shell/Help runner, Mahjong, Sudoku/Word Search and Pairs/Fifteen/Noughts/Flags runners pass; the latter covers 96 layouts and real rounds/completions with no runtime exceptions. Production Solitaire reloads Heritage artwork offline. Current progression, Daily, cabinet/journal, equipment and visual-first suites all pass, including exact saved-state retention and real offline reward equipment.

### Individual check results

| Check | Result | Evidence |
| --- | --- | --- |
| `test` | PASS | [Log](evidence/solitaire-recovery/verification/test.txt) |
| `typecheck` | PASS | [Log](evidence/solitaire-recovery/verification/typecheck.txt) |
| `lint` | PASS | [Log](evidence/solitaire-recovery/verification/lint.txt) |
| `build` | PASS | [Log](evidence/solitaire-recovery/verification/build.txt) |
| `verify:seo` | PASS | [Log](evidence/solitaire-recovery/verification/verify-seo.txt) |
| `test:seo-browser` | PASS | [Log](evidence/solitaire-recovery/verification/test-seo-browser.txt) |
| `verify:game-identities` | PASS | [Log](evidence/solitaire-recovery/verification/verify-game-identities.txt) |
| `test:solitaire-artwork` | PASS | [Log](evidence/solitaire-recovery/verification/test-solitaire-artwork.txt) |
| `test:achievement-artwork` | PASS | [Log](evidence/solitaire-recovery/verification/test-achievement-artwork.txt) |
| `test:reward-artwork` | PASS | [Log](evidence/solitaire-recovery/verification/test-reward-artwork.txt) |
| `test:solitaire-design` | PASS | [Log](evidence/solitaire-recovery/verification/test-solitaire-design.txt) |
| `test:solitaire` | PASS | [Log](evidence/solitaire-recovery/verification/test-solitaire.txt) |
| `test:gameplay` | PASS | [Log](evidence/solitaire-recovery/verification/test-gameplay.txt) |
| `test:mahjong` | PASS | [Log](evidence/solitaire-recovery/verification/test-mahjong.txt) |
| `test:visual-polish` | PASS | [Log](evidence/solitaire-recovery/verification/test-visual-polish.txt) |
| `test:puzzles` | PASS | [Log](evidence/solitaire-recovery/verification/test-puzzles.txt) |
| `test:remaining` | PASS | [Log](evidence/solitaire-recovery/verification/test-remaining.txt) |
| `test:games-room` | PASS | [Log](evidence/solitaire-recovery/verification/test-games-room.txt) |
| `test:progression` | PASS | [Log](evidence/solitaire-recovery/verification/test-progression.txt) |
| `test:daily` | PASS | [Log](evidence/solitaire-recovery/verification/test-daily.txt) |
| `test:collection` | PASS | [Log](evidence/solitaire-recovery/verification/test-collection.txt) |
| `test:rewards` | PASS | [Log](evidence/solitaire-recovery/verification/test-rewards.txt) |
| `test:visual-first` | PASS | [Log](evidence/solitaire-recovery/verification/test-visual-first.txt) |

These are automated browser and visual-inspection results, not owner approval or physical-device acceptance.

## Remaining owner acceptance

Review the comparison sheets at native size, especially 10, all twelve Classic
courts, Heritage, the vertical long stack and drag captures. Approve the recovery
visually before further Solitaire polish. Passing tests alone is not acceptance.

Use [the M19I Android checklist](../../context/M19I_OWNER_ANDROID_CHECKLIST.md) for
physical Android finger comfort, OS gesture interruption/rotation, installed PWA
safe areas/chrome, actual browser/pinch zoom, TalkBack/keyboard traversal, older
player recognition and a full human game. No physical device, human playthrough
or assistive-technology sign-off is claimed. Automated production-worker offline
checks are separate from installed-PWA device acceptance.
