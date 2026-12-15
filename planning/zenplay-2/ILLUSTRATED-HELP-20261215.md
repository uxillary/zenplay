# Illustrated Help pilot — Solitaire

The owner selected one illustrated Help panel as the next polish step. Solitaire
is the pilot. The owner subsequently accepted its visual style and explicitly
requested [FreeCell next](FREECELL-HELP-20261215.md). Other games keep their existing
Help. Local only; physical-device and release acceptance remain separate.

## What changed

Open Solitaire and select **Help**. Three static teaching diagrams appear first:

1. A black 7 goes onto a red 8; the caption also explains the King-only empty column.
2. An Ace starts an empty foundation, then the same suit builds upward.
3. The stock turns cards into the waste; its top card is playable, respecting Draw 1/3.

A short first-move tip introduces tap-then-destination control. All existing rules,
keyboard controls, save/offline explanation and tips remain in **All rules &
keyboard controls**. The illustrated strategy guide, installation guidance, related
games, utility links, game-owned Help extras and existing Close Help remain.

`src/components/help/SolitaireHelp.tsx` owns this pilot and its narrowly scoped CSS.
The diagrams reuse the game's exact vector suit silhouettes, vertical index and
single large suit for numbered cards. They are decorative; adjacent ordinary text
explains every example. No court artwork or live card renderer is changed. No
game engine, preference, stored hand, dialogue focus behaviour or shared card CSS
changed. The Help dialog has its own bounded padding for enlarged-text reflow.

The production HTML check now finds the matching end of the outer Help disclosure
instead of stopping at the nested rules disclosure. It still requires a closed
native Help containing all related navigation and no rules leaking into the game.

## Evidence and validation

[Evidence](evidence/illustrated-help-20261215/) contains one baseline and two final
views, phone/light and desktop/dark, plus logs. Final images are
`help-light-390.png` and `help-dark-1280.png`.

- 39 existing Solitaire rules/persistence and SEO discovery tests pass.
- TypeScript and the isolated production build pass; the final contrast-only CSS
  change receives a fresh production client build.
- Focused ESLint and the 55-document production HTML/SEO check pass.
- All eight permanent Solitaire design regression groups pass; no extra regression
  screenshots were requested.
- `scripts/verify-illustrated-help.mjs` passes three focused groups and six layouts:
  320/390/1280, light/dark, and 400% text. Diagrams remain 120 × 90px, independent
  of header icon sizing. The enlarged live game has a pre-existing 327px page at
  the 320px emulated width; the Help panel remains inside the requested viewport,
  has no internal horizontal overflow and adds no page overflow.
- Native input verifies full rules, focus on opening, Escape/Close Help focus
  return, identical saved-hand state, another game's unchanged Help, and opening
  the illustrated Help after a genuine offline reload using the normal homepage
  service-worker registration flow. No runtime exceptions.

Limit: the separate Vite-based `src/seo/render.test.ts` loader stalled, including
one bounded isolated retry. Its seven cases timed out before rendering. Their
unit result remains unverified; the successful production SSR build and all 55
production HTML documents are separate evidence, not a claim those tests passed.
Unrelated suites were not repeated. Real-device zoom and assistive-technology
acceptance remain owner tasks.

The isolated preview is `node_modules/.tmp/illustrated-help-dist`, port 5188.
No commit, push, hosted change or publication. The owner subsequently approved
the pilot's visual style and selected FreeCell as the next panel.
