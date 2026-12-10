# ZP05A.1 — Visual cohesion and premium gameplay polish

**Owner visually accepted — 10 December 2026**, as recorded in the ZP05B brief. This supersedes the original pending visual-acceptance statements below. Physical-device acceptance, artwork provenance, production indexing, release-level PWA acceptance and the previously unreproduced intermittent blank card-back thumbnails remain open.

10 December 2026 · Europe/London. Implemented locally on the supplied `main` checkout, preserving the existing uncommitted ZP04/ZP05A work. **Stop for owner visual acceptance.** No deploy, publication, merge or new dependencies.

Compare [Solitaire](http://127.0.0.1:4185/games/solitaire/) and [Mahjong](http://127.0.0.1:4185/games/mahjong/), then [home](http://127.0.0.1:4185/). Restart with `npm run preview -- --host 127.0.0.1 --port 4185 --strictPort` after `npm run build`.

- Shared finish: coordinated action rails, stronger 1.45rem icons, quiet selected/pressed states, warm paper dialogs and a restrained double-ring completion seal. Dark chrome uses layered forest tones. Homepage refinement is limited to material, edges and focus colour.
- Solitaire: adaptive outer gutters; warmer card stock and directional shadows; layered baize lighting using existing table colours; larger live/deck/back previews, textured swatches and consistent selected checks. A broad thumbnail image rule was also resizing court artwork; it is now scoped to backs. Explicit thumbnail dimensions and a patterned loading fallback guard against empty preview space. The owner's original intermittent blank state was not reproduced and needs owner-browser confirmation. Original artwork is untouched.
- Traditional numbered pips are the fresh-profile default. Existing explicit preferences and older stored profiles without a face field retain their presentation. Classic remains the default collection; Heritage remains optional. Simplified faces, Large Print and contrast controls remain available.
- Mahjong: warmer ivory bevels, consistent lower-right contact shadows, clearer layers and less muddy blocked faces. Existing face proportions, symbols, selected/hint outlines, saved spatial geometry, enlarged targets, native pan and Large free tiles remain. Compact segmented view controls and visual tile/material previews match Solitaire. Decorative previews reflow at enlarged text sizes.
- Heading-frame fix: input-aware route focus suppresses the pointer-generated heading frame even after keyboard use, while retaining route announcements and genuine keyboard focus. Homepage keyboard focus uses the brand colour.

## Verification

Passed: 241 unit regressions, lint, production/SSR/PWA build, SEO build verification, Solitaire/Heritage browser checks, Mahjong browser checks and the all-eight-game shared gameplay suite. Browser coverage includes drag/tap/pan, keyboard and modal focus, saved-session continuity, actual endgame completion/statistics, offline artwork/play/resume and shared forced-colour/reduced-motion behavior. Initial parallel Edge startup timeouts were resolved by running browser suites sequentially. Build reports the existing stale Browserslist data warning; no dependency update was needed.

The new `npm run test:visual-polish` checks both themes, 320/390/768/1280 widths and 844×390 landscape, ≥9px card gutters with ≥39px cards (320px Heritage check: 40.39px cards), ≥52px enlarged Mahjong faces, extra-large-text/high-contrast appearance reflow, all five backs, modal focus return and mixed keyboard/pointer route focus. [Focused results](evidence/zp05a-1/checks.json).

Four retained gameplay captures only: [Solitaire before](evidence/zp05a-1/solitaire-before.png) / [after](evidence/zp05a-1/solitaire-after.png), [Mahjong before](evidence/zp05a-1/mahjong-before.png) / [after](evidence/zp05a-1/mahjong-after.png). No new review website. Before views retain the earlier material styling; deals differ, so they compare materials/layout rather than moves. The local production preview was separately verified to return HTTP 200 for both games and remains running for review.

## Outstanding acceptance

Owner visual acceptance of the actual games and appearance dialogs; physical iOS/Android interaction, long Solitaire stacks, Mahjong exposed targets, real browser zoom/forced-colour and assistive-technology/older-player comfort. Original artwork approval/provenance, production indexing/privacy and stable-origin two-release installed-PWA acceptance remain release gates. Local browser/offline checks do not close these. No remaining game transformation, audio, achievements, progression, backend or payment work was started.
