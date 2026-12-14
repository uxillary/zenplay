# Latest ZenPlay frontend published · 14 December 2026

The owner explicitly requested publication of the latest changes after the GitHub
sync. The verified static candidate was published at **19:38 UTC / London** to
[playadfree.games](https://playadfree.games/).

- Deployment: `dff53489-1888-45ce-8837-ace65a9da7d8`.
- Previous production / static rollback target: `f2f0262d-331e-4bde-9c31-ef8a77c9e698`.
- Source: Git commit `9bf4b46e910f15d726231fe66b58cd2cb1d9d746`, plus the two
  preserved live availability notices in navigation metadata and the payment policy.
- Frozen candidate SHA-256:
  `659fd3d64e60368c4e2448b683da3b204e523d8612f65a7b5cafd4d4e3baa0d7`.
- [Published source recovery](../../scripts/backup/recovery/deployed-latest-site-20261214.json)
  records the exact base, source delta, build flags and artifact hashes.

## Published changes and preserved services

The release includes the profile collection hub and jewel studio, favourite shelf
and local PNG cards, saved looks and appearance feedback, shared site navigation,
settings/install improvements and achievement ribbons from the synced source.
Production account sync, opt-in showcases and existing live profile-star checkout
remain configured as before. The accepted purchase contract is unchanged.

Production and preview configuration were compared before/after and were unchanged.
Analytics remains off; public pages retain indexing and private utilities retain
noindex headers. The sitemap still contains 21 public URLs. No database migration,
backend deployment, provider configuration change, purchase or refund was performed.

## Verification

Production TypeScript/SSR/PWA builds, SEO verification, scoped lint and all seven
focused renderer tests passed. The same source's 409 application/function tests,
eight Solitaire checks, complete gameplay/offline/update browser regression,
23-route navigation suite and 43 profile-star browser scenarios were reused from
the immediately preceding GitHub sync and shelf qualification.

The exact production artifacts passed a disposable Edge browser check before
upload. After publication, eight public routes/service-worker responses matched
the candidate hashes. Actual public mobile navigation, Settings, Profile,
achievements and payment policy passed; the full accepted contract matched.
An existing dedicated disposable account confirmed live availability and the
quantity/consent gate. Checkout endpoints were blocked in the isolated browser,
the Buy button was never clicked, and there were zero checkout requests.

Two fresh phone captures were inspected. Evidence is isolated under
[`evidence/latest-site-release-20261214/`](evidence/latest-site-release-20261214/).
Physical-device/player studies and broader roadmap gates retain their recorded
status; this is the owner's targeted frontend publication approval.

For a static rollback, use the prior deployment above. Do not restore an earlier
database over financial activity. Installed clients retain the existing explicit
Update now flow and are not forcibly refreshed during play.
