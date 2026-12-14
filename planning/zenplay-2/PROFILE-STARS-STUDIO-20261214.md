# Profile previews and a usable jewel shelf

Owner asked to continue the star/profile development path on 14 December. This is
a bounded follow-up to [personal displays](PROFILE-STARS-DELIGHT-20261214.md),
with the existing cute artwork, 20 forms, milestones and £2 unit price retained.

## Player changes

- Purchase previews show exactly which named forms and included display settings
  become available. If the form stays the same, the preview identifies the new
  gold light marks. Before/after miniatures show their actual palettes and both
  light-mark counts. The purchase quantity and GBP total remain explicit.
- Stars beyond 100 are disclosed as count-only additions, including a quantity
  that crosses 100 partway through. No extra form, light progression or setting
  is invented to justify those additions. These calculations are display-only;
  payment, confirmation and ownership continue through the existing ledger path.
- When both are unlocked, an earlier form and previewed setting can be applied
  together with “Use this look”. A locked setting keeps the action disabled.
- The optional three-jewel shelf has labelled left/right/remove controls. Its
  order persists with the existing account/provider-mode device preferences.
  Home uses the same verified order and excludes currently unowned favourites.
- Clicking a Home shelf jewel opens that specific appearance via the validated
  `star_preview` query. This is a public appearance preview, never an ownership,
  equip or purchase selector. The actual worn badge stays unchanged until the
  player chooses to wear an unlocked form.

No financial handler, quantity reservation, refund allocation, contract, SQL,
provider configuration, live switch or analytics was changed in this milestone.
No deployment, charge or external message was performed. The existing named v2
hosted rollout and G11/G12 remain separate approval scopes.

## Verification

Evidence is in `evidence/profile-stars-studio-20261214/`; run
`node --experimental-strip-types scripts/verify-star-studio.mjs` for the affected
browser scenarios. Existing financial/database evidence is retained rather than
repeating unchanged backend acceptance. The local fixture uses the actual
request/read/signed-event handlers with synthetic payments and progression only.
Real volunteers and physical-device acceptance remain outstanding.

Shared-workspace Home/Settings work landed during verification. The first browser
attempt encountered a stylesheet import before that file had been written. The
rerun used the completed stylesheet. An existing rendering test also assumed
that a help panel could not contain another native disclosure; the newly nested
install-help disclosure exposed that test-parser limitation. The test now matches
the balanced outer panel and still verifies all eight pages' teaching and related
links. No teaching content was removed or rewritten to make the test pass.

The [five-player kit](PROFILE-STARS-PLAYER-REVIEW-20261214.md) now includes precise
purchase-benefit and shelf-arrangement probes. Its results are intentionally blank
until real people participate.

## Completed checks

387 unit/function tests, production build, typecheck and scoped lint passed. All 19 affected browser scenario groups passed, including exact purchase benefits, palette/light-count rendering, no preview-created purchases, applying owned looks, shelf order/removal persistence and direct Home previews with unchanged ownership. The existing 320/390/768/1440 reflow, dark-mode, reduced-motion, refund and account-isolation checks were retained. All eight permanent Solitaire design regression checks passed with extra captures disabled.

[Desktop](evidence/profile-stars-studio-20261214/profile-desktop.png) · [Phone](evidence/profile-stars-studio-20261214/profile-phone.png) · [Purchase preview](evidence/profile-stars-studio-20261214/purchase-preview.png) · [Verification](evidence/profile-stars-studio-20261214/verification.json). Prior milestone evidence is preserved.
