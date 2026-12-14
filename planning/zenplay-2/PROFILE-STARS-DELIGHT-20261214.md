# Personal star displays and collection value

Owner approved the expanded incentive and experience proposals on 14 December.
This milestone implements the player-facing additions locally. It retains £2 per
star, all 20 named forms and their existing thresholds, original jewel artwork,
fresh ownership verification, and the separate free progression system.

## What changes

**Every intervening star has a visible detail.** The larger jewel mount has a row
of tiny gold light marks between named forms. At 75 stars Polaris has zero of 24
marks; 76 has one, 99 has 24, and 100 becomes Celestial. Marks describe collection
progress even when wearing an earlier form. They never change the 32px badge
silhouette or add a fan behind it. At/above 100 no further detail is promised.
The exact chosen purchase can be previewed before checkout, with the correct GBP
total, changed mount and unchanged actual owned badge/count. All named forms have
their own short, original personality description.

**Completed trays unlock included display settings.** First light completes at
5 (Honey oak); Jewel box at 15 (Midnight velvet); Northern skies at 35 (Northern
glass); Deep cosmos at 100 (Celestial inlay). Classic green remains available from
the start. Tray descriptions, distinct restrained tints and completion borders
make the cabinet more personal. Benefits and thresholds are disclosed in advance.
Locked settings can be previewed; using them requires the fresh verified total.
After a refund, an unavailable setting falls back to Classic green. No extra
purchase, chance, reward currency or gameplay benefit is introduced.

**Compare the real profile with the desired look.** Two small profile cards use
the player's own name, the current verified badge, chosen setting and genuine
selected emblem. The future card is explicitly labelled as a preview. Purchase
previews show the selected quantity/GBP price and fine-progress changes; previews
do not grant ownership. Signed-out/unverified readers are asked to verify before
an account-specific remaining cost is asserted.

**Enjoy a finished purchase.** After a verified reveal, Wear/Keep/Done leads to
“Your profile is ready”, with focus moved to that heading. The player can admire
their profile, download their card or return to games. Purchase controls stay
closed/absent in that ending until the player chooses to browse again. Existing
verification, consumed-receipt, cancellation, replay and reduced-motion rules
remain. Ordinary restoration does not create another reveal or finished state.

**A shelf and a genuine playing story.** Up to three unlocked favourite forms can
be placed on an optional Home shelf. Favourites and setting choices are scoped to
the existing account/provider-mode device preference; locked favourites disappear
from the displayed shelf after a refund. A separately chosen earned emblem comes
from actual local progression records and can sit beside the star on Profile,
comparison cards and Home. It works without displaying a purchased badge. This
free choice is device-local, independent of online commerce and requires an
actual earned/recognised record. Purchase and restoration never award emblems.
The local SVG card now reflects the chosen display setting and optional earned
emblem label; name/emblem text is escaped and account/payment details are omitted.

## Scope and evidence

No price, quantity reservation, refund allocation, frozen contract, applied SQL,
provider configuration, analytics, customer email or hosted service was changed.
These are additional profile display options, derived from existing verified
quantity and actual local earned records. The earlier v2 quantity rollout remains
a separate named approval scope in [the collection handoff](PROFILE-STARS-COLLECTION-20261214.md).
Live sales remain disabled; G11/G12 and physical-device/owner acceptance stay open.

Evidence belongs in `evidence/profile-stars-delight-20261214/`. The browser fixture
uses real request/read/signed-event handlers with synthetic local payments only.
The earned-emblem scenario uses the actual gameplay-event/progression service with
a synthetic completed Pairs session, not an invented paid achievement. No real
player study has been performed. The first browser pass found a missing return
control for non-form previews; the corrected control is included in the rerun.

Run `node --experimental-strip-types scripts/verify-star-delight.mjs` for the
affected browser scenarios. Existing collection/database financial evidence is
retained; this UI milestone does not require another database migration.

The [five-player kit](PROFILE-STARS-PLAYER-REVIEW-20261214.md) includes follow-up
questions on these additions. Session results must be filled by real volunteers;
simulated purchases cannot establish willingness to pay or dopamine effects.

## Completed validation

384 unit/function tests, production build and scoped lint passed. All 16 affected browser scenario groups passed, including restored preferences, refund fallback, the actual colours rendered on the profile, and an SVG download with the selected setting and earned emblem. Reflow was checked at 320/390/768/1440px, with reduced-motion and dark-mode checks retained. All eight permanent Solitaire design regression checks passed; extra Solitaire captures were disabled.

The rendered review also found a stylesheet-specificity clash that kept the main hero green despite an applied display setting; that is corrected and computed-colour assertions now cover it.

[Desktop](evidence/profile-stars-delight-20261214/profile-desktop.png) · [Phone](evidence/profile-stars-delight-20261214/profile-phone.png) · [Collection trays](evidence/profile-stars-delight-20261214/collection-trays.png) · [Verification report](evidence/profile-stars-delight-20261214/verification.json). Historical collection evidence is unchanged.
