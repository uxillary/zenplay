# ZenPlay 2.0 — ZP01 owner review

**Latest — ZP07E, 11 December 2026:** [Visual-first polish and comparisons](ZP07E.md) is ready for owner acceptance. [Local preview](http://127.0.0.1:4177/) · [Cabinet](http://127.0.0.1:4177/achievements/) · [Collections](http://127.0.0.1:4177/collections/). Less default copy, larger emblems, visual dates/status, compact Journal records and clearer feedback; details remain available. [Permanent design guidance](design-principles.md) · [Three prioritised artwork requests](../../assets/rewards/ZP07E-artwork-requests.md). Approval to proceed from D is recorded separately from formal visual acceptance. Earlier unconfirmed gates remain; stop after E, before ZP08. No deploy, publish or merge. Older handoffs below are historical.

**Latest — ZP07D, 10 December 2026:** [Collectible rewards and personalisation](ZP07D.md) is ready for owner review: eight usable cosmetics, persistent ownership/equipment, in-game appearance choices, restrained combined unlock feedback and [exact future-artwork specifications](../../assets/rewards/README.md). [Collections preview](http://127.0.0.1:4177/collections/). [Development-only memory inspector](http://127.0.0.1:5178/dev/rewards/) has locked/owned/equipped examples without player-data writes. The owner authorised proceeding from C; this does not independently verify C visual acceptance. A remains unconfirmed, B remains accepted/committed. Stop after D; E is unstarted. All release gates remain; no deploy, publish or merge. Earlier handoffs below are historical.

**Latest — ZP07C, 10 December 2026:** [Achievement Cabinet and Playing Journal](ZP07C.md) are implemented locally for owner visual and functional acceptance: 27 real achievements, genuine dated history, separate older statistics, homepage entries and an [exact external artwork handoff](../../assets/achievements/README.md). [Cabinet](http://127.0.0.1:4177/achievements/) · [Journal](http://127.0.0.1:4177/journal/). ZP07B is owner approved and committed, confirmed by the C brief. ZP07A acceptance remains unconfirmed. Stop after C; retain all release gates. Earlier handoffs below are historical.

**Latest — ZP07B, 10 December 2026:** [The Daily Table](ZP07B.md) is implemented locally: three deterministic challenges, dedicated dated play/saves, archive, homepage progress and cumulative accomplishments. [Local preview](http://127.0.0.1:4176/daily/). Stop for owner visual and functional acceptance. ZP07A acceptance remains pending explicit owner confirmation. All release gates remain; no deploy, publish or merge.

**Previous ZP07A handoff, 10 December 2026:** [Player progression foundations](ZP07A.md): local events across all eight games, five achievements, restrained feedback and daily/cosmetic interfaces. ZP06 owner visual acceptance is recorded. Stop after ZP07A for owner acceptance; ZP07B–E remain planned. Retain outstanding release gates; no deploy, publish or merge. Earlier milestone updates below are historical.

**Latest — ZP06, 10 December 2026:** [The personal games room](ZP06.md) is ready for local owner visual review: saved games first, favourites/recent games, the illustrated library and existing personal records. [Homepage preview](http://127.0.0.1:4173/). ZP05D implementation is consolidated into ZP05C; ZP05C owner visual acceptance is confirmed on 10 December 2026. The dated ZP05C/ZP01 notes below are historical. Stop after ZP06; retain release gates; no deploy, publish or merge.

**Previous ZP05C handoff — 10 December 2026 (superseded above):** ZP05A.1 and ZP05B are owner visually accepted. [ZP05C remaining-game polish](ZP05C.md) covers Pairs, Fifteen Puzzle, Noughts & Crosses and Flags Quiz for local owner visual review. See the [roadmap](roadmap.md), [current polish backlog and release gates](ZP05C.md) and [exact Mahjong artwork handoff](../../assets/README.md). Run `npm run preview -- --host 127.0.0.1 --port 4190 --strictPort` after `npm run build`; all eight game preview links and before/after evidence are in ZP05C. The ZP01 review below is historical reference. Stop after ZP05C for owner visual acceptance; do not commit, merge, deploy or publish.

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
