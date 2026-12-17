# Discover visual refresh — 17 December 2026

Owner request: improve the long article list with clearer formatting and visuals.

Discover now groups all 24 current search articles into five illustrated shelves:
Cards & memory, Sudoku, More puzzles, Print & keep and Everyday play. Two links
show per shelf; native More disclosures expose the remaining articles without
JavaScript. All links remain in initial HTML, each in one topic. The three feature
articles have illustrated covers. Game guides use a smaller desktop grid and
compact app-icon tiles on phones. Browse by topic jumps directly to the shelves.

Changes are scoped to the Discover index. Existing articles, metadata, routes,
gameplay and saves are retained. Existing concurrent workspace drafts are preserved.
No publication, Git operation or hosted service change. Owner visual/device
acceptance and existing release gates remain open.

## Verification

- Production build (including TypeScript), scoped ESLint and whitespace check pass.
- Twelve renderer/discovery unit tests pass, including static/client markup parity.
- SEO verification passes all 61 current route documents and precache references.
- `node scripts/verify-discover-refresh.mjs` passes four widths (320, 390, 768,
  1440), unique article coverage in initial HTML, keyboard disclosure, actual
  article navigation and Back, theme-token checks, and 200% text with all shelves
  open. No runtime errors in this focused run.
- Permanent `test:solitaire-design` passes all eight groups, with captures disabled
  and new structured evidence kept separately.
- Existing organic-discovery browser suite passes topic coverage/disclosure,
  chooser controls and keyboard/Pairs/Back, two acquisition articles, canonical
  and play/install paths, and Solitaire/Back. It then times out waiting for
  `navigator.serviceWorker.controller`; the complete suite and offline reopening
  are **not qualified**. Its stale nine-game expectation was updated to the
  current ten-game catalogue. No unrelated offline changes were attempted.

Evidence: [desktop](evidence/discover-refresh-20261217/desktop.png),
[phone](evidence/discover-refresh-20261217/phone.png),
[focused checks](evidence/discover-refresh-20261217/checks.json), and
[Solitaire checks](evidence/discover-refresh-20261217/solitaire/).
Both final index captures were visually inspected; interim oversized phone guide
tiles were corrected before the retained final captures. Historical evidence is
untouched. A local production preview is available at
<http://127.0.0.1:4173/discover/>.
