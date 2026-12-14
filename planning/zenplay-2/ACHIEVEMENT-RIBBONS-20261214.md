# Achievement ribbon artwork — 14 December 2026

Local visual refinement requested by the owner. The 27 achievement emblems now use a pleated brass silhouette, layered enamel face, folded colour-matched fabric tails, fine gold trim and a curved front ribbon. Several central motifs have stronger ivory silhouettes and game details for smaller displays. Forest, petrol blue and burgundy remain the three art families; undiscovered emblems retain a quiet neutral treatment.

The change is confined to the existing vector renderer and its emblem styles. The approved raster-import pipeline, semantic IDs, requirements, recorded ownership, equipment, accessible HTML labels and Solitaire composition are preserved. Raster deliveries still take precedence, with the vector as the resilient fallback. No new asset download is required.

## Visual review

- [Desktop before](evidence/achievement-ribbons-20261214/before-1440.png) / [desktop after](evidence/achievement-ribbons-20261214/after-1440.png).
- [Phone before](evidence/achievement-ribbons-20261214/before-390.png) / [phone after](evidence/achievement-ribbons-20261214/after-390.png).
- [Dark detail](evidence/achievement-ribbons-20261214/after-detail-dark.png).

Captures use actual isolated Edge renders and a disposable progression fixture with 16 earned and 11 discoverable emblems. Earlier milestone evidence remains intact.

## Verification

- 406 application/function tests and all three achievement artwork pipeline tests pass.
- Typecheck, lint, production build and SEO verification pass.
- Focused artwork browser check: all 27 emblems, earned/discoverable states, unique SVG paint references, decorative accessibility semantics, desktop/390px fit and dark detail opening. [Results](evidence/achievement-ribbons-20261214/after-verification.json).
- Existing collection browser suite: all six groups pass, including genuine unlocks, migration/records, keyboard/forced-colour/reduced-motion checks, responsive scaling and production-worker offline reopening. [Results](evidence/achievement-ribbons-20261214/collection/checks.json).
- Permanent Solitaire design regression: all eight groups pass, without additional screenshots. [Results](evidence/achievement-ribbons-20261214/solitaire/results.json).

The production checks run after `npm run build` and `npm run verify:seo`; prerendering must finish before browser suites begin. Reproduce the focused artwork check with `node --experimental-strip-types scripts/verify-achievement-ribbons.mjs`.

Owner visual review and physical-device acceptance remain open. This artwork task performs no commit, push or deployment and does not close broader roadmap gates.

## Owner-requested polish follow-up

The owner preferred the initial redesign and requested further refinement. The next pass preserves its silhouette and palette while adding individual brass pleats, softer enamel glazing, a recessed inner edge, ribbon creases, stitched hems and a shaded curved sash. Playing-card and spade alignment is corrected; Sudoku digits, separate Fifteen tiles, Noughts & Crosses pieces, heart highlights and the globe/stand now have more consistent detail.

- [Artwork inspection sheet](evidence/achievement-ribbons-polish-20261214/after-artwork-study.png): twelve actual rendered motifs plus small earned/discoverable examples. This is a disposable review scene, not a new product page.
- [Current cabinet desktop](evidence/achievement-ribbons-polish-20261214/after-1440.png), [phone](evidence/achievement-ribbons-polish-20261214/after-390.png) and [dark detail](evidence/achievement-ribbons-polish-20261214/after-detail-dark.png).

Fresh checks pass: TypeScript/production build, focused lint, SEO, [artwork browser assertions](evidence/achievement-ribbons-polish-20261214/after-verification.json), [six existing collection groups including offline/accessibility](evidence/achievement-ribbons-polish-20261214/collection/checks.json) and [eight Solitaire design groups](evidence/achievement-ribbons-polish-20261214/solitaire/results.json). The artwork assertions also check every vector stays within its square canvas. Prior 406 application tests and artwork-import tests are retained from the initial pass; this follow-up changes vector artwork and its verification only.

New evidence is kept in its own `achievement-ribbons-polish-20261214` folder. The earlier renders remain available above. This follow-up remains local for visual review, without publication or progression-rule changes.
