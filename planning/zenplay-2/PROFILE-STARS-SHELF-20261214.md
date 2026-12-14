# A personal jewel shelf and a card to keep

The owner requested more rewarding collecting and showing off, with a simple
visual profile. This local follow-up uses existing favourite choices rather than
adding another collection system.

- A visible owned signature gem becomes a larger portrait beside the profile
  name, with the player's initial retained as a small monogram. The original
  32px badge and independently earned emblem remain beside the name.
- Up to three chosen favourites sit on a small shelf inside the profile header.
  The order follows the existing Style shelf editor. Selecting a favourite wears
  it directly, without another menu or inspection step.
- The shelf appears only for verified owned favourites while the badge is visible.
  Quiet profiles retain their initial and omit decorative shelf artwork. Offline
  or unverified account reads remove the display; refunds filter unavailable forms.
- Explicit wardrobe wearing now restores badge visibility, matching the studio's
  Wear action. It never creates ownership or changes quantity.
- Save shelf card creates an 800×600 PNG locally with the display name, signature
  gem, ordered favourites, chosen owned setting and optional earned-emblem label.
  It contains no account identifier, receipt, price, star count or verification certificate.
  Saving never uploads or publishes it. A short message reminds the player that
  the card contains their name and sharing is their choice.
- The export validates owned forms/settings, embeds local jewel images and
  escapes text. Hidden or unavailable forms cannot be embedded. Missing artwork
  fails visibly. Account/display changes during preparation cancel the download.

The existing three-view studio, 20 forms, thresholds, £2 pricing, progression and
financial handlers remain intact. Public sharing controls and their explicit
consent remain separate. No hosted operation, migration, publication or sale
activation is included; G11/G12 and actual player/device acceptance stay open.

## Verification

New evidence belongs in `evidence/profile-stars-shelf-20261214/`. The extended
`scripts/verify-star-shelf.mjs` retains the previous simulated checkout and profile
flow, and adds header shelf ordering/wearing, the actual PNG download, hide/show,
offline/account isolation and refund checks. Pure SVG-builder tests cover escaping,
complete Unicode, owned-only artwork, hidden badges, locked settings and errors.
The artwork URL resolver is injected into the browser downloader so the pure
builder tests do not require a browser asset loader.

The existing hub regression supports a new evidence-directory override and a
capture-off flag, preserving its earlier screenshots while allowing this local
integration check without redundant captures.

409 unit/function tests, TypeScript and scoped lint passed. All 43 star/profile
browser scenario groups passed, including the inherited checkout/refund,
milestone, saved-look and appearance-Undo flow. New checks downloaded and read the
actual 800×600 PNG, verified shelf order/direct wearing, hide/show, offline and
account behaviour, and a signed-fixture refund removing an unavailable favourite.
The profile shelf reflows at 320/390/768/1440px.

Two new screenshots and the actual exported PNG were visually inspected:
[Desktop profile](evidence/profile-stars-shelf-20261214/profile-shelf-desktop.png) ·
[Phone profile](evidence/profile-stars-shelf-20261214/profile-shelf-phone.png) ·
[Shelf card](evidence/profile-stars-shelf-20261214/zenplay-jewel-shelf.png).
Earlier captures are unchanged. `npm run test:profile-stars` now runs the extended
shelf regression.

The production SSR/prerender/PWA build passed with client output isolated at
`node_modules/.tmp/star-shelf-production-20261214`. The existing profile-hub
regression passed all four scenario groups and six layouts with captures disabled,
including independent visitor preview, explicit publication consent and refund/
offline behaviour. These were local simulations, with no hosted publication.
All eight permanent Solitaire design checks passed with extra captures disabled.
The [verification record](evidence/profile-stars-shelf-20261214/verification.json)
and logs distinguish automated local results from real player/device acceptance.
