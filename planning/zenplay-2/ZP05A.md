# ZP05A — Premium Mahjong experience

10 December 2026 · Europe/London. Implemented locally; **stop for owner visual acceptance**. ZP04B/C has provisional implementation acceptance. Existing uncommitted Solitaire/Heritage changes were preserved on the supplied `main` checkout. No branch change, commit, merge, publication or deployment.

## Local preview

[Play Mahjong](http://127.0.0.1:4185/games/mahjong/). To restart: `npm run build`, then `npm run preview -- --host 127.0.0.1 --port 4185 --strictPort`. This serves this computer only.

Try Enlarge/panning and Fit board on a phone-sized viewport; match an exposed pair, Undo and Hint. Compare Large free tiles, Appearance, light/dark Display, tile labels and enlarged text. Review on desktop, tablet, portrait and landscape. Owner visual acceptance is pending; emulator results do not establish physical-device comfort.

## Delivered

- Continuous woven jade table, with indigo and linen alternatives and quieter dark variants. Shared navigation, Display, Help, dialogs and completion remain in use. Compact bottom actions and a simple visual appearance dialog replace surrounding control clutter.
- Warm ivory faces, bevels, green bases, restrained shadows, clearer layers and distinct selected/hinted/blocked states. Traditional black numerals/red 萬, a larger single-circle emblem and a framed white dragon refine existing vectors without changing semantic identities. Clear ivory increases face/ink/edge contrast. Global high contrast and Simple Mode take precedence.
- Stable bounds derived from every saved slot, including removed slots. Rendering uses the engine's layer offsets and footprint in both axes; removing a pair does not resize/recentre the remaining board. Overview fits both available width and height with outer breathing room. Tile art retains consistent proportions.
- Enlarge is the initial spatial view: at least **52px face width**, with native horizontal/vertical touch/trackpad/scrollbar panning when required. Fit board gives an orientation view; Large free tiles retains the same engine eligibility/matching rules with unobscured labelled targets. Partially exposed spatial targets can be smaller than the full tile face: that limitation is explicit, and the alternative remains available.
- Immediate selection/mismatch/blocked feedback, short removal ghosts, newly free highlights, Hint focus, Undo restoration and existing shared completion presentation. Removed pieces leave engine state immediately; animation never delays the next move. Reduced-motion settings suppress movement and departure ghosts. Arrow keys/Enter, focus rings and live announcements remain available.
- Lightweight UI-only tile-pack/surface descriptors and local appearance storage. Existing game schema, labels, engine, matching rules, Turtle slots, saves, statistics and earned/unlimited Hint behavior are unchanged. **No Mahjong shuffle existed in the supplied engine or UI**; no new shuffle rule was introduced. Audio remains ZP08.

## Artwork handoff

[Exact specifications](../../assets/README.md): 42 uniquely named semantic faces; SVG `0 0 100 120` or 400×480px transparent sRGB PNG masters; 8-unit/32px safe inset; art only; glyphs converted to paths; CSS owns ivory, bevels and depth. Optimised browser faces ≤20KB each / ≤700KB per pack. Retain originals, rights/generation provenance and hashes; preserve the existing vector/contrast fallback and test the approved pack offline before activation. No placeholder collection or asset-management application was created.

## Verification

`npm test` (241 regressions), `npm run lint`, production/SSR build and SEO build verification pass. `npm run test:mahjong` reuses the existing disposable Edge/CDP helper. [Detailed results and geometry](evidence/zp05a/checks.json). It verifies 320/360/390/768/1024/1440px and 844×390 landscape, full-board bounds, enlarged faces, native swipe cancellation, exposed spatial touch matches, unmatched/blocked feedback, stacking hit order, keyboard arrows/Enter, Hint, Undo, appearance/label/session persistence, enlarged text/high contrast/reduced motion/left-handed actions, schema-1 endgame completion and one recorded completion, plus actual installed-worker offline reload/match/Undo/resume. No runtime exceptions. The existing all-eight-game browser regression also passes, including shared dialogs, other-game responsiveness and offline gameplay.

Four representative captures only: [desktop jade](evidence/zp05a/desktop-jade.png), [phone enlarged](evidence/zp05a/phone-enlarged.png), [dark landscape overview](evidence/zp05a/landscape-dark.png), [accessible free tiles](evidence/zp05a/phone-accessible-free-tiles.png). The first inspection exposed enlarged-text title wrapping and status/toolbar crowding; responsive header/flexible board corrections were verified before refreshing those same four views. Fit overview deliberately has small symbols at narrow/short viewports; Enlarge and Large free tiles provide interactive alternatives.

## Final polish backlog and release gates

The owner's latest Solitaire recording is carried forward without reopening a redesign:

| Observation | Follow-up |
| --- | --- |
| Cards sit too close to viewport edges | ZP05A.1 adds adaptive safe gutters while retaining seven-column alignment and phone readability. Real-thumb/long-stack acceptance remains open. |
| Appearance controls remain utilitarian | ZP05A.1 adds larger deck/back/material samples, consistent collection shelves and corner check marks across both games. Owner acceptance pending. |
| Some back thumbnails appeared blank during interaction | ZP05A.1 scopes a generic image rule that distorted deck artwork, reserves explicit back-preview dimensions and adds a patterned loading fallback. All five original sources load through repeated selection/reopening; original intermittent blank state remains unreproduced. Confirm in the owner's browser before closure. |
| Playing surfaces need tactile depth | ZP05A.1 adds baize lighting, fine weave and richer dark gradients to Solitaire, matching Mahjong's quieter cloth and ivory finishing. No source artwork modified. |
| Bottom toolbar icons could be more prominent | ZP05A.1 unifies 1.45rem stronger icons, translucent action rails and pressed feedback. Phone reach remains a physical-device gate. |
| Traditional numbered pip arrangements may suit new players better | ZP05A.1 makes traditional pips the fresh-profile default. Saved simplified/large-print/high-contrast choices remain authoritative; stored profiles missing the face field retain simplified rendering. Classic remains the default deck, Heritage optional. |

See [ZP05A.1 delivery and remaining gates](ZP05A.1.md). This updates the polish backlog; it does not close owner visual or release acceptance.

**Open release gates:** owner visual acceptance of this exact Mahjong composition; physical iOS/Android portrait/landscape panning, exposed target precision, assistive-technology and older-player comfort; real browser zoom/forced-colour review; original artwork/provenance approval; production indexing/privacy configuration; stable-origin two-release installed-PWA update acceptance. Local offline tests and source-level opt-in worker checks do not close those gates. Other-game redesign, backend/payment work, audio, progression and new games remain outside ZP05A.
