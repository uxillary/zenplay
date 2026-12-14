# Homepage visual refresh · 14 December 2026

Owner requested stronger iconography, imagery, concise copy and general visual/layout improvements. This local pass concentrates on the homepage while retaining the Classic green/cream identity.

- Larger editorial welcome, brief introduction and direct game/guide links.
- Original decorative still life composed from the existing court artwork and CSS game objects; no external assets, fonts or services added.
- Consistent labelled SVG navigation icons, favourite stars and game-link arrows.
- Rounded library cards, softly layered artwork, compact empty favourites row and clearer Daily Table action.
- Responsive compact illustration, existing accessibility tokens, reduced motion and Simple Mode support. Actual Solitaire faces, artwork selection, board and drag rendering are unchanged.

## Evidence

New evidence lives in [home-refresh-20261214](evidence/home-refresh-20261214/). Historical captures are preserved. Four captures total: before/after at 1440px and 390px.

- `node scripts/verify-home-refresh.mjs`: passes 320/390/768/1440 layouts, 44px primary controls, dark/high contrast, 200%/400% text, persistent favourite, actual Sudoku launch/resume and no runtime exceptions.
- `npm run test:games-room`: passes existing returning-play, keyboard/touch, saves/completion, records, 320–1440 layouts, 400% text, forced colours, offline resume and blocked-storage checks. New `ZENPLAY_ROOM_EVIDENCE` override isolates evidence; `ZENPLAY_TEST_CAPTURES=0` avoids redundant captures.
- `npm run test:solitaire-design`: all eight checks pass, with evidence redirected into this milestone and captures disabled.
- `npm run lint`: passes.
- `npm run verify:seo`: passes after successful Vite SSR/client/PWA bundling.
- `npm run test:seo-browser`: passes on isolated rerun, including all eight games, 31 prerendered shells, hydration/navigation, preserved saves, touch/mouse dragging, 200%/400% reflow, offline routes and the two-worker update lifecycle. Zero runtime exceptions or console warnings. The first run timed out during a CDP evaluation while other checks were running; no product failure was reported.
- Full `npm test`: 379/380 pass. Existing `src/stars/collection.test.ts:18` expects preferences without the newly implemented `setting`, `shelf` and `favourites` defaults.
- Standard `npm run build` is blocked by an existing profile-star interface mismatch: `ProfileAppearance.tsx` supplies `keepsake`, absent from `ProfileStars` props. Vite SSR/client/PWA bundling independently succeeds; that does not establish TypeScript success. These unrelated in-progress profile files were preserved.

Local preview: `http://127.0.0.1:5192/`. Native Windows HTTP reachability confirmed (200); the in-app browser could not reach loopback. Open the preview in a normal local browser.

Owner visual review remains pending. No commit, push, deployment, payment activation or previous acceptance-gate changes are included.
