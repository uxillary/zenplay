# Inspecting jewels and trying looks freely

The owner asked to continue improving stars and profiles on 14 December. This
local milestone follows the [lookbook](PROFILE-STARS-LOOKBOOK-20261214.md).

## Player experience

- Selecting a gallery form opens a close-up inside its collection tray. The jewel,
  its story, a miniature beside the player's name and relevant actions stay where
  the player is browsing. The existing top comparison also follows the selection.
- Previous/Next follows the currently filtered forms, including chapter changes.
  Keyboard focus follows the inspector, and Close or Escape returns to its card.
  Removing the last filtered favourite returns focus to the filter instead.
- An unlocked form can be worn with the current owned display setting or added
  to the three-favourite shelf. A locked form shows the exact remaining £2-per-star
  cost and can become a pinned goal. Guests see the complete milestone cost and
  a sign-in action, without a claim about their ownership or remaining cost.
- Undo restores the previous appearance choice: worn form or automatic evolution,
  display setting, matching accent and badge visibility. It also works after
  wearing a saved look. Only the latest choice in this studio visit is remembered;
  purchases, collection quantity, saved looks and earned rewards are untouched.
- Undo requires verified ownership of both the previous form and setting. A
  refund can disable it, offline use is disabled, and account changes discard its
  history. A newer appearance choice from the profile hub clears stale Undo.
- A failed device-storage write leaves the inspector open and reports failure.
  Profile cards still follow the actual chosen appearance, rather than a preview.

The intended benefit is easier exploration and a more personal collection. This
is a usability hypothesis; it does not establish increased purchasing or a
psychological response. Existing cute artwork, 20 forms, thresholds, £2 pricing,
financial handlers and release controls remain as before.

## Verification and boundary

New evidence belongs in `evidence/profile-stars-inspector-20261214/`. The extended
`scripts/verify-star-inspector.mjs` retains the accepted lookbook flow and adds
inline actions, keyboard/filter focus, storage failure and appearance Undo across
account, offline, wardrobe and refund changes. All payments are synthetic and
loopback-only. The permanent Solitaire regression is run separately.

No hosted configuration, migration, publication or sale activation is part of this
milestone. G11/G12, physical-device acceptance and the real-player sessions in the
[review kit](PROFILE-STARS-PLAYER-REVIEW-20261214.md) remain separate.

## Completed validation

402 unit/function tests, TypeScript checking, scoped lint and the production
SSR/prerender/PWA build passed. Client build output was isolated at
`node_modules/.tmp/star-inspector-production-20261214` to avoid disturbing another
task's output. All 31 affected browser scenario groups passed with three new
screenshots. Browser coverage includes a locked background preview before
wearing from the inspector: the actual owned setting is preserved.
All eight permanent Solitaire design checks passed, with extra captures disabled.
The [verification record](evidence/profile-stars-inspector-20261214/verification.json)
and its logs distinguish local automated evidence from device/player acceptance.

The new gallery and saved-look panel initially had matching sibling keys; browser
checks caught duplicate controls after account/profile changes. The gallery now
has a separate key namespace, and the regression verifies a single lookbook.
The Home navigation check also waits for the independently loaded wardrobe header
before asserting its actual badge. No arbitrary wait or ownership bypass was added.

[Desktop inspector](evidence/profile-stars-inspector-20261214/inspector-desktop.png)
· [Phone inspector](evidence/profile-stars-inspector-20261214/inspector-phone.png)
· [Appearance Undo](evidence/profile-stars-inspector-20261214/appearance-undo.png).
`npm run test:profile-stars` now runs this extended regression. Earlier scripts
and evidence are retained.
