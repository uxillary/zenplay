# ZenPlay 2.0 — ZP01 owner review

**Current — 10 December 2026 (Europe/London):** [ZP05A.1 visual cohesion and premium gameplay polish](ZP05A.1.md) is ready for owner visual acceptance. ZP04B/C is provisionally accepted as an implementation milestone; Classic remains Solitaire's default and Heritage is optional. See the [roadmap](roadmap.md), [updated polish backlog](ZP05A.md) and [exact Mahjong artwork handoff](../../assets/README.md). Run `npm run preview -- --host 127.0.0.1 --port 4185 --strictPort` after `npm run build`, then compare [Solitaire](http://127.0.0.1:4185/games/solitaire/) and [Mahjong](http://127.0.0.1:4185/games/mahjong/). The ZP01 review below is historical reference; no new standalone review website has been created. Stop for owner acceptance; do not deploy, publish or merge.

Open [the visual review](index.html), or run this from the repository root:

```powershell
node planning/zenplay-2/tools/serve.mjs
```

Browse **http://127.0.0.1:4174/planning/zenplay-2/index.html**. The server listens on this computer only. It does not publish anything. The HTML files and direction previews also work when opened directly; the local server gives more consistent navigation.

## Review order

1. Read the verdict and inspect the current screenshots in the visual review.
2. Explore Classic Premium, Modern Calm and Cosy Arcade. Each screen picker contains all seven requested views. Compare the same view across directions.
3. Review the proposed programme and owner decisions. The recommendation is a starting point, not an approved brand selection.

## Deliverables

| Deliverable | Readable source | Browser view |
| --- | --- | --- |
| Actual repository / production state | [Current-state audit](current-state-audit.md) | [Report](reports/current-state-audit.html) |
| All eight games and cross-game experience | [Game assessment](game-by-game-assessment.md) | [Report](reports/game-by-game-assessment.html) |
| Competitor patterns and sources | [Competitive research](competitive-research.md) | [Report](reports/competitive-research.html) |
| Three visual directions | [Direction notes](visual-directions.md) | [Compare](index.html#directions) |
| Proposed experience principles | [Design principles](design-principles.md) | [Report](reports/design-principles.html) |
| Asset and sound requirements | [Asset requirements](asset-requirements.md) | [Report](reports/asset-requirements.html) |
| ZP01–ZP12, dependencies and acceptance | [Prioritised roadmap](roadmap.md) | [Report](reports/roadmap.html) |
| Decisions and review gate | [Owner decisions](owner-decisions.md) | [Report](reports/owner-decisions.html) |
| Evidence and verification scope | [Evidence notes](evidence/README.md) | [Screenshot browser](gallery.html) |

## Scope and preservation

Initial checkout: `main`, `223ed529ef59fca3e34fa39d3c0100860cf4e015`, clean. All authored changes are under `planning/zenplay-2/`. No game, asset source, save schema, dependency, environment file, hosted configuration, deployment, account, payment, Git ref or existing context document was changed. Local production builds regenerate ignored `dist/` and `dist-ssr/`. No commit, push, merge, publish or deployment was performed.

Previews use original HTML/CSS/SVG and the existing CC0 English-pattern court assets. They are illustrative layouts with sample progress and lightweight feedback controls; they do not integrate or replace the real game engines, and they never touch production saves. No generated bitmap or sound pack has been commissioned in this phase.

## Reproduce evidence

```powershell
npm run build
node planning/zenplay-2/tools/capture-audit.mjs
node planning/zenplay-2/tools/deeper-audit.mjs
node planning/zenplay-2/tools/capture-directions.mjs
node planning/zenplay-2/tools/build-review.mjs
```

`capture-production.mjs` makes read-only public requests in a disposable Edge profile. It needs external network access; the initial sandbox DNS failure is retained in `evidence/audit.json`, and the successful independent production pass is in `evidence/production.json`. Evidence is a dated observation, not an automated certification of all game outcomes or supported devices.
