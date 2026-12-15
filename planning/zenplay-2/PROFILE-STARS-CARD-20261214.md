# A more personal collector card

The owner singled out the shelf card for improvement while asking to keep the
profile visual and simple. This refinement keeps the existing shelf choices and
download action, with no new menus or sharing steps.

- The signature jewel occupies a softly lit display beside the player's name.
  A restrained frame, gem-coloured glow and quieter brand labels create a more
  deliberate keepsake composition.
- The worn form's existing chapter and short story add character without a new
  rarity system. Favourite gems sit on an open display instead of boxed tiles;
  the current signature has a small visual marker.
- The PNG export is now 1200×900. Complete Unicode names fit on up to two lines;
  text remains escaped and invalid XML controls are normalised. A real browser
  bounds check covers long names, emoji and wide letters.
- The profile header's generic subtitle now uses the visible signature gem's own
  name/story. Quiet profiles keep a short neutral subtitle. The existing three
  studio views, wearing controls and shelf order remain as before.

Ownership, hidden-badge handling, refunded-form fallback, missing-artwork errors
and cancellation after account/display changes retain the earlier shelf-card
rules. Exports remain local and opt-in, with no account identifiers, prices,
payment data or verification certificate. No hosted operation, publication,
migration or sale activation is included. £2 pricing and the 20 forms are unchanged.

## Verification scope

At the initial check, the main workspace had concurrent unfinished FreeCell/
navigation changes: the profile could not boot because its stylesheet import was
missing, TypeScript reported FreeCell model fields and full tests failed in SEO
navigation metadata. These unrelated files were left intact.

An ignored review snapshot at `.star-card-review.local` contains committed
baseline `47ea345`, its source assets and these candidate files:

- `src/stars/shelfCard.ts`
- `src/stars/shelfCard.test.ts`
- `src/profile/CollectionHub.tsx`
- `scripts/verify-star-shelf.mjs`

This is an isolated validation copy, not another published checkout. Its reports
and captures use the new `evidence/profile-stars-card-20261214/` folder in the
main workspace. Earlier shelf captures and PNGs remain intact. The current shelf
browser regression defaults to this new folder and checks the larger PNG size.

The four focused card tests pass in the main workspace. The isolated baseline
passes 410 unit/function tests, TypeScript, 44 browser scenario groups and all
eight permanent Solitaire design checks. Its production SSR/prerender/PWA build
passed at `.star-card-review.local/dist-card`. The browser flow exercises the
actual download alongside existing collection, checkout and refund scenarios.
The emoji fitting correction was prompted by an actual SVG text-bounds failure.

As the concurrent game work progressed, a fresh current-workspace typecheck and
all 420 current unit/function tests passed. A separate current-profile startup
check confirmed the three studio views with no uncaught browser exception and no
extra screenshots. The full visual regression and production build retain the
isolated-baseline scope above; they do not constitute acceptance of FreeCell.

Two profile screenshots and the actual PNG were inspected. The
[verification record](evidence/profile-stars-card-20261214/verification.json) and
logs distinguish current-workspace checks from the isolated review build. No
real-device session, publication or deployment was performed.

[Collector card](evidence/profile-stars-card-20261214/zenplay-jewel-shelf.png) ·
[Profile on phone](evidence/profile-stars-card-20261214/profile-shelf-phone.png).
Real player/device acceptance and G11/G12 remain separate.
