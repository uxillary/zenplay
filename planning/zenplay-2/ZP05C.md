# ZP05C — Remaining games: visual polish and interaction cohesion

**ZP06 scope reconciliation — 10 December 2026:** Flags is already delivered and verified within this milestone. The originally planned ZP05D implementation is consolidated into that completed scope; no additional Flags transformation is required. ZP05C was explicitly owner visually accepted on 10 December 2026. Its visual gate is closed; physical-device and release gates remain open. [ZP06 games-room delivery and retained gates](ZP06.md).

10 December 2026 · Europe/London. Local implementation on the supplied checkout. **ZP05B is explicitly owner visually accepted**, alongside ZP05A.1. ZP05C covers the four remaining ZP05 games identified in the roadmap and game assessment: Pairs, Fifteen Puzzle, Noughts & Crosses and Flags Quiz. **Stop for owner visual acceptance. No commit, merge, deploy or publication.**

## Local previews

[Pairs](http://127.0.0.1:4190/games/pairs/) · [Fifteen Puzzle](http://127.0.0.1:4190/games/fifteen/) · [Noughts & Crosses](http://127.0.0.1:4190/games/noughts-crosses/) · [Flags Quiz](http://127.0.0.1:4190/games/flags/).

Reference games: [Solitaire](http://127.0.0.1:4190/games/solitaire/) · [Mahjong](http://127.0.0.1:4190/games/mahjong/) · [Sudoku](http://127.0.0.1:4190/games/sudoku/) · [Word Search](http://127.0.0.1:4190/games/word-search/).

After `npm run build`, restart the local production preview with `npm run preview -- --host 127.0.0.1 --port 4190 --strictPort`. The running host-local preview is hidden and bound to loopback only; it is not published.

## Delivered

- **Pairs:** compact landscape-proportioned cards on linen, indigo diamond backs drawn in SVG, familiar existing illustrated faces, deliberate layouts for 6/8/12 pairs, preserved large-card alternative, slim collection progress and legible matched/hint states. Light card stock stays readable against a deeper dark table. Existing mismatch inspection time, hint duration and save normalisation remain unchanged.
- **Fifteen:** a walnut tray, ivory pieces, recessed empty slot and underlined movable edges. Numbers scale with the tray to avoid double-digit clipping in landscape. A legal slide moves only its numbered tile for 160ms; both the stored reduced-motion preference and the system preference give immediate placement. Invalid moves explain the neighbouring-tile rule without moving anything. Arrow keys navigate spatially, Enter/Space retain the original move action, and focus follows the moved tile. Solvable generation, move counts and schema-1 saves remain intact.
- **Noughts & Crosses:** a reliably square ceramic board, shared-stroke cross/ring vectors, sage and terracotta identities with corresponding dark colours, restrained placement animation, marked winning squares, a clear current-player cue, attached New Round/move rail and existing immediate Play Again. Arrow keys complement Tab/Enter/Space. Two-player and both computer difficulties, round statistics and replacement confirmation remain.
- **Flags Quiz:** a composed atlas-like setup and a flag-led spread, compact numbered country choices, native local flag SVGs, slim mode/region/progress line and responsive question/answer placement. Correct/incorrect text and symbols remain alongside colour. Next sits with feedback before the separate optional learning material; focus still follows questions, answers and results. Classic, Practice retries, Reverse, all regions and existing learning hooks remain. Results reuse the accepted completion seal.
- Scoped game CSS reuses shared fonts, semantic tokens, icons, buttons, Help, Display and modal components. Responsive phone/tablet/desktop and short-landscape compositions, enlarged-text reflow, high contrast, forced colours, Simple Mode and reduced motion retain the established settings. Larger text or the explicit large-piece alternative may require vertical page scrolling.
- A rapid Help-to-Display regression exposed an existing focus-return race. Display now uses `GameDialog`'s existing explicit return target, so closing it restores its own control across all eight games. The browser regression waits for actual focus restoration. No accepted board or engine was changed by this shared correction.
- The Mahjong regression exposed repeated Hint leaving focus on the Hint control when the hinted tile ID already matched its current focus ID. Hint now explicitly returns to the highlighted tile; a repeated-Hint regression covers it. Mahjong appearance, engine and save geometry remain unchanged.

No engines, country data, puzzle generation, persistence schemas, statistics contracts, stored settings, accepted game designs, canonical URLs, metadata, SEO/Help separation, service worker, PWA identities or dependencies changed. Flags and Noughts retain their existing session-only rounds; no cross-reload save or new progression feature is implied. No audio, advertising, accounts, commerce or hosted configuration work.

The new diamond back and cross/ring paths are original code-native SVG geometry. Existing Pairs face drawings and authoritative local country flags are reused; no imported or generated bitmap artwork was added. This does not close the programme's artwork-provenance gate.

## Evidence and validation

Genuine captures use the existing isolated Edge/CDP helper and production preview, with a seeded opening board in each disposable browser profile. Before captures were taken before app edits; after captures show the built implementation. Each pair uses the same viewport and theme: 1280×900 light or 390×844 dark. No mockups or image editing.

| Game | Desktop before / after | Phone before / after |
| --- | --- | --- |
| Pairs | [Before](evidence/zp05c/pairs-desktop-before.png) / [After](evidence/zp05c/pairs-desktop-after.png) | [Before](evidence/zp05c/pairs-mobile-before.png) / [After](evidence/zp05c/pairs-mobile-after.png) |
| Fifteen | [Before](evidence/zp05c/fifteen-desktop-before.png) / [After](evidence/zp05c/fifteen-desktop-after.png) | [Before](evidence/zp05c/fifteen-mobile-before.png) / [After](evidence/zp05c/fifteen-mobile-after.png) |
| Noughts | [Before](evidence/zp05c/noughts-crosses-desktop-before.png) / [After](evidence/zp05c/noughts-crosses-desktop-after.png) | [Before](evidence/zp05c/noughts-crosses-mobile-before.png) / [After](evidence/zp05c/noughts-crosses-mobile-after.png) |
| Flags | [Before](evidence/zp05c/flags-desktop-before.png) / [After](evidence/zp05c/flags-desktop-after.png) | [Before](evidence/zp05c/flags-mobile-before.png) / [After](evidence/zp05c/flags-mobile-after.png) |

Capture metadata: [before](evidence/zp05c/captures-before.json), [after](evidence/zp05c/captures-after.json). Reproduce after with `node --experimental-strip-types scripts/capture-remaining.mjs after`; preserve the original before evidence.

Additional final 844×390 dark views: [Pairs](evidence/zp05c/pairs-landscape-after.png), [Fifteen](evidence/zp05c/fifteen-landscape-after.png), [Noughts](evidence/zp05c/noughts-crosses-landscape-after.png), [Flags](evidence/zp05c/flags-landscape-after.png). Completion captures: [Pairs](evidence/zp05c/pairs-completion.png), [Fifteen](evidence/zp05c/fifteen-completion.png), [Noughts](evidence/zp05c/noughts-crosses-completion.png), [Flags](evidence/zp05c/flags-completion.png).

Reproduce the complete sequential check set with `npm run test:zp05c`. [Command results and timestamps](evidence/zp05c/regressions/results.json) link to the retained plain-text logs; [focused results](evidence/zp05c/checks.json) retain all 96 layout measurements. Earlier milestones' evidence is restored byte-for-byte after their suites; fresh results live under `zp05c/regressions/`. The Edge helper now waits for the requested loader's actual load event, rather than accepting the previous document's ready state. Browser suites use disposable profiles; Windows sandbox transport timeouts were resolved by running the final checks on the host with the same local-only tooling.

### Unit tests, lint and production build

Passed 241 unit regressions, six artwork-processing tests, ESLint and the TypeScript/SSR/client/PWA production build. No dependencies changed. The existing stale Browserslist-data and Node module-register deprecation warnings remain.

### All-eight-game regression

Passed the all-eight-game SEO/browser acceptance and shared-gameplay suites, plus dedicated Solitaire/Heritage, Mahjong, accepted visual-polish and Sudoku/Word Search checks. Covers real moves, Home/Continue/history, no board remount through Help/Display, statistics/save continuity, route identities and no runtime exceptions. Repeated Mahjong Hint now explicitly returns keyboard focus to the highlighted tile.

### Responsive layout and light/dark inspection

The focused production suite passes 96 measurements across both themes at 320/360/390/768/1280 and 844×390. Includes all Pairs sizes with existing matched cards, all Flags modes, square Fifteen/Noughts boards, ≥44px targets, attached Pairs feedback/Noughts actions fitting short landscape, and text growth to 400%. Genuine desktop, phone, landscape and completion captures are visually inspected; this does not substitute for physical-device comfort.

### Keyboard, touch, accessibility and reduced motion

Passed actual CDP mouse/touch/key input: Pairs mismatch lock, hint and full six-pair finish; Fifteen illegal-move feedback, arrow/Enter movement, focus following the tile and a real two-move saved endgame; Noughts win/draw/replay and full rounds at both computer difficulties; Flags three modes, all six regions, Practice with an actual retry, answer locks and prompt/Next/results focus. Both light and dark high contrast retain black-on-white feedback. Forced colours, enlarged pieces, handedness, modal focus return, the stored reduced-motion preference and system reduced motion are checked. Fifteen records one animation for a normal slide and none under either reduced-motion preference.

### Offline play, persistence, resume and PWA

Passed production-service-worker offline reload and real play in all four changed games, exact schema-1 Pairs/Fifteen sessions, completion/statistics and existing all-eight-game offline/discovery/alias checks. The worker update fixture verifies no forced active-game refresh, Later, explicit Update now and retained local data. Six resumable games retain their saves; Flags/Noughts retain their established session-only behaviour. Native install and genuine two-release installed-PWA acceptance remain open.

### SEO and preview verification

Passed 13 distinct HTML documents, canonical/discovery/metadata/structured-data checks, aliases/404s, sitemap/robots MIME, preview noindex headers and all eight manifests/icons. Help remains separate from the playing area. All eight host-local [review URLs returned HTTP 200](evidence/zp05c/preview.json). No production indexing, privacy configuration, hosting or public responses were changed or certified.

## Polish backlog and release gates

- **Closed:** explicit ZP05B owner visual acceptance received 10 December 2026; recorded in roadmap, ZP05B delivery/backlog and owner decisions. This closes its visual gate, not release gates.
- **Closed — owner visual acceptance received 10 December 2026:** ZP05C Pairs proportions/back/face/matched balance, Fifteen materials/slide feedback, square Noughts marks/finish/rematch, Flags setup/flag/choices/learning composition, both themes and short landscape. No next milestone is authorised by passing automated checks.
- **Retained physical-device gates:** iOS/Android portrait/landscape, comfortable touch and one-handed reach, real pinch/browser zoom, native installation, assistive-technology speech and older-player comfort. Automated Edge input/geometry is evidence of browser behaviour, not physical-device acceptance.
- **Retained release gates:** artwork approval/provenance, production indexing/privacy decisions and release-level installed-PWA acceptance, including stable-origin two-release updates with genuinely different assets and exact save continuity. No hosted verification or configuration change was made here.
- **Retained earlier follow-up:** intermittent blank Solitaire card-back thumbnails, previously unreproduced, need owner-browser confirmation. Mahjong partially exposed spatial targets and long Solitaire stacks still require physical comfort review.
- Pairs large-card mode and enlarged text may scroll vertically. Flags/Noughts remain session-only as before. New mastery, setup persistence, assistance engines, sound, content expansion and daily/progression remain outside this polish milestone.
