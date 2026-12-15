# Completed website milestones published · 15 December 2026

The owner requested a commit and publication of additional completed work while
excluding ongoing work. The selected source was frozen before the new Sudoku
polish turn began at 00:09 UTC. The idle profile and SEO milestones and earlier
completed site/game milestones were included; newer Sudoku/editorial edits and
all book research, manuscripts, PDFs and KDP work were left outside the release.
The changing working tree was not used for the production build.

## Published scope

- FreeCell as a separate ninth game, its own saves/install identity/guide, and
  completed FreeCell and Solitaire presentation/feedback polish.
- Weekly puzzle journeys, separate attempts and earned edition keepsakes.
- Owner-selected site branding and root icons, preserving game identities.
- Profile collection cards, constellation progress, image previews and accessible
  one-time lighting, with unchanged purchase ownership and financial contracts.
- Sixteen original Discover resources, including interactive FreeCell teaching,
  printable Solitaire rules, installation/offline help and relevant play paths.

Source commit: `61e98b98065d1da77d4148f2f3d1046c3b2bdd57` —
`[CI Skip] Add completed games, profiles and discovery updates`.

Published at **00:24 UTC / London** to [playadfree.games](https://playadfree.games/):
deployment `a15b28ec-02c7-4b04-9549-f4e88807566c`.
Previous production / static rollback target:
`cea1f59f-9042-4ab8-973d-815871a6094d`.
Frozen production candidate SHA-256:
`cee8b61f3ec68c49ae081cda4b5b256372e3650906f0b2b415e91e70df254087`.

[Source recovery](../../scripts/backup/recovery/deployed-completed-site-20261215.json)
records the exact committed base, artifact hashes and production build flags.
[Release evidence](evidence/completed-site-release-20261215/) retains the frozen
source selection, qualification and public readback. Historical captures remain.

## Verification and preserved services

The combined frozen snapshot passed all **435 application/function tests**, lint,
TypeScript, SSR/client/PWA builds and SEO checks. The full browser suite passed all
nine games, saves/history, offline reopening and explicit accepted-update reload,
with no runtime exceptions or console warnings. This resolves the earlier
branding milestone's unqualified update step. All eight permanent Solitaire groups
and the expanded FreeCell browser suite passed without additional captures.
Earlier milestone evidence covers the completed profile, journey and editorial
interactions; the combined snapshot also passed production-configured browsing.

After publication, 26 live page/service-worker responses matched the candidate
hashes, including every new public route. The sitemap matches the candidate's
39 public URLs. Production navigation, new pages, account form, sharing controls,
full accepted payment contract and checkout consent gate passed in disposable
Edge. Two existing milestone renders and the actual public phone render were
inspected. There were zero checkout requests; Buy was never clicked.

Production and preview configuration were unchanged. Account sync, opt-in public
showcases, existing £2 star checkout, indexing/private noindex and analytics-off
settings remain. No database migration, backend deployment, provider-setting
change, purchase or refund was performed. Physical-device/player studies and
broader roadmap gates retain their recorded status; indexing/traffic is not
established merely by publication.

Installed clients retain the explicit Update now flow. A static rollback uses the
previous deployment above; it must not restore an older database over user or
financial activity. Publication records are pushed with `[CI Skip]` to avoid a
duplicate deployment.
