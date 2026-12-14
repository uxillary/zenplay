# A visual studio with fewer layers

The owner requested a more rewarding stars/profile experience with a visual UI,
less text and less nesting. This local follow-up preserves the existing cute
20-form artwork, thresholds, £2 unit price, earned rewards and purchase controls.

- Jewels, Style and Saved looks are three direct studio views. One panel is
  visible at a time. Arrow keys, Home and End move between the labelled tabs.
  Account changes return to Jewels; switching views preserves drafts and filters.
- Four chapter reward cards show the included display style, five miniature
  jewels, verified collected states and the exact remaining stars/GBP cost.
  Unverified accounts see total milestones rather than a false remaining cost.
  Completion ticks require verified ownership and disappear after a refund.
- A reward card opens its display preview directly in Style. It cannot grant or
  apply a locked display. Unlocked displays retain the existing appearance Undo.
- Display controls, shelf arrangement and named looks no longer live inside
  disclosure drawers. Comparison appears in Style, with purchase-benefit preview
  navigating there directly. Checkout and essential financial information remain
  available independently of the selected studio view.
- The primary wear/pin action stays beside the selected jewel. Secondary style
  controls move into Style, and repeated helper copy is shorter. Existing inline
  inspection, saved no-star looks, card downloads and refund fallback are retained.

This is intended to make exploration and collection progress easier to enjoy;
automated checks do not establish increased purchasing or a psychological effect.
No financial handler, migration, remote configuration or live activation changes
are included. G11/G12 and actual player/device acceptance remain separate.

New evidence belongs in `evidence/profile-stars-workspace-20261214/`. The extended
`scripts/verify-star-workspace.mjs` retains the previous inspector/purchase flow,
using native pointer input on the visible workspace tab before accessing its
controls. It adds keyboard/flat-layout checks, chapter reward previews and
separate responsive checks for all three views. All purchases are simulated.

## Validation

404 unit/function tests, TypeScript, scoped lint and the production
SSR/prerender/PWA build passed. Client build output is isolated at
`node_modules/.tmp/star-workspace-production-20261214`. All 34 affected browser
scenario groups passed, including the earlier purchase, refund, saved-look,
storage-failure and appearance-Undo checks. The flat views are checked separately
at 320/390/768/1440px; keyboard tab navigation and 44px minimum tab targets pass.
All eight permanent Solitaire design checks passed with extra captures disabled.
The [verification record](evidence/profile-stars-workspace-20261214/verification.json)
and logs record automated local evidence; real device/player acceptance is open.

The first browser attempt missed the initial screen-ready deadline; the successful
run includes the complete flow. A test-only attempt to clear an already-cleared
preview was corrected to select Jewels directly. No application ownership guard
or checkout control was bypassed.

[Jewels](evidence/profile-stars-workspace-20261214/jewels-desktop.png) ·
[Saved looks](evidence/profile-stars-workspace-20261214/saved-looks-desktop.png) ·
[Phone style view](evidence/profile-stars-workspace-20261214/style-phone.png).
The current `npm run test:profile-stars` runs this suite. Earlier captures and
scripts are retained as historical evidence.
