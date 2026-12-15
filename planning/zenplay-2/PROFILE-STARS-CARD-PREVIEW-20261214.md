# A collection card worth opening

The owner requested continued visual improvements to the stars and profile,
keeping the collection special and simple to show off. This local follow-up makes
the existing card an inspectable part of the profile rather than a blind download.

- The favourite shelf has one **View my card** action. It prepares the existing
  1200×900 PNG and opens it in a large, quiet close-up with **Save image** and
  **Done**. The profile retains its existing shelf and three studio views.
- The card remains the focal point: signature gem, personal name, growing
  constellation, chosen favourites and owned display. The preview and download
  use the same prepared image; saving does not regenerate a different card.
- Opening does not download or publish anything. The short note identifies the
  included profile name and leaves sharing to the player.
- The native modal contains keyboard focus, starts on Done, supports Escape and
  returns focus to its opener. Its image description names the actual signature,
  collected-form count, favourites, display and optional earned emblem.
- A short entrance respects reduced motion. Controls and framing support high
  contrast and forced colours. The preview fits narrow phones and short windows.
- Changes to account, verification, quantity, visibility or card contents dismiss
  an open preview. Pending preparation cannot restore an older context, even if
  the player returns to the same appearance. Image URLs are revoked on closing.

The original twenty forms, cute badge artwork, £2 price, progression thresholds,
financial handlers and public-showcase consent are preserved. No deployment,
migration, provider operation or sale activation is included in this follow-up.
Current production remains governed by its separately recorded approvals; G11/G12
and actual player/device acceptance retain their outstanding scope.

## Verification

New evidence belongs in `evidence/profile-stars-card-preview-20261214/`; previous
captures and exports remain intact. The existing profile suite now exercises the
native card preview, keyboard closing and focus, no-download opening, matching
preview/download SHA-256 hashes, four viewport widths and ownership invalidation.
Final results are recorded in that folder's `verification.json`.

430 unit/function tests, TypeScript and scoped lint passed. All 47 local
profile/star browser scenario groups passed, including identical preview/export
hashes, Escape and Done returning focus to the explicitly tracked opener, refund
and offline dismissal, and no stale preview reopening. A focused component check
also covers those closing and invalidation cases. The full regression found the
focus-return defect during preparation; the final implementation and rerun fix it.

[Desktop close-up](evidence/profile-stars-card-preview-20261214/profile-card-desktop.png)
and [phone close-up](evidence/profile-stars-card-preview-20261214/profile-card-phone.png)
were reviewed. The two screenshots replace repeated profile captures for this
milestone. Both actual 1200×900 PNGs were downloaded. All eight permanent Solitaire
design checks passed with additional captures disabled. The SSR/client/PWA build
passed with isolated client output at
`node_modules/.tmp/star-card-preview-production-20261214`. Logs and the
[verification record](evidence/profile-stars-card-preview-20261214/verification.json)
distinguish this local automated evidence from real player/device acceptance.
