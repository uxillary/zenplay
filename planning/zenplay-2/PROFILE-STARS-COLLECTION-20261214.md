# Profile star collection experience

**Hosted follow-up complete, 14 December:** owner separately approved the exact
v2 migration, six frozen payment functions and one £10 Stripe TEST purchase/refunds.
[Hosted results and remaining release gates](STAR-COLLECTION-HOSTED-20261214.md).
Five → four → zero ownership, confirmation Save, account isolation, signed replay
and historical preservation passed. Test purchases are closed again; real payments
and public UI publication remain OFF. The local delivery below is historical.

Owner requested all the collection improvements on 14 December. This is local
implementation and review evidence, not a live launch or a hosted acceptance claim.

## Player experience

- Cute original jewels, all 20 forms and existing thresholds retained. Four trays
  of five: First light, Jewel box, Northern skies and Deep cosmos. Locked forms
  remain fully previewable; unlocked forms can be worn, or automatically evolve.
- Optional matching profile accent and a private-device Home signature. Actual
  ownership is always freshly verified. Sign-out/offline removes the owned badge;
  refunds fall back to an available form. Appearance choices never grant ownership.
- Pin a future form with honest remaining stars/GBP cost. Progress continues
  between later forms; the final 75→100 milestone still costs £50. No invented
  rarity, chance, urgency, expiring streak, leaderboard or gameplay advantage.
- A short, dismissible reveal only for this tab's initiated checkout after a
  verified payment and frozen confirmation. Account/mode/session isolation and a
  consumed receipt prevent reload, restoration and event-replay celebrations.
  Reduced motion is respected. An optional user-triggered chime uses existing
  enabled/muted/volume controls; it never unmutes audio.
- Local SVG profile-card download contains the chosen display name and worn art,
  no account email, payment reference or spend total. It is an opt-in image, not
  ownership evidence or automatic public sharing.
- Actual earned emblems from the existing progression records appear separately
  as free keepsakes, with Cabinet and Playing Journal links. No paid progress.

## Quantity and contract upgrade

Choose 1–25 whole stars, **£2 per star**, default one. A nearby pinned/next goal has
an exact-quantity shortcut. No discount, bonus currency, subscription or automatic
quantity adjustment inside Stripe. The server validates quantity and the immutable
reservation amount; Checkout uses the existing £2 Price with the selected quantity.

The new, unapplied migration is
`supabase/migrations/20261214110000_profile_star_collection.sql`. Existing applied
migrations are preserved. It adds atomic quantity reservation, frozen quantity and
correct full confirmation, and counts only confirmed eligible units. A £2 partial
refund removes one unit; £2.01 removes two. Cumulative maximum refunds prevent
stale events restoring units. Open/lost disputes withhold the entire order; a won
dispute restores unrefunded units only. v1 single-star contracts remain immutable
and retain their original any-refund-removes-one-star result.

New contracts are `profile-stars-{test,live}-gbp2-20261214-v2`. The complete v1 text
remains frozen in source, old contracts and confirmations. The migration switches
both star checkout controls OFF and live qualification OFF. It retires the old
reservation RPC; stale endpoints fail closed rather than creating another order.
The generated catalogue-unit amount preserves all other fixed-offer price checks.

## Verification and release boundary

Evidence belongs in `evidence/profile-stars-collection-20261214/`. Database tests
use disposable loopback PostgreSQL, including eight concurrent reservations,
legacy preservation, cumulative/fractional refunds, refund-before-success,
dispute recovery, quantity limits and account/provider-mode isolation. Browser
tests use the real request/read/signed-webhook handlers in the local fixture.
No real provider charge, customer email, remote migration or deployment is made.

Run `node scripts/verify-star-collection-db.mjs` and
`node --experimental-strip-types scripts/verify-star-collection.mjs`, then the
required permanent Solitaire regression. Review the reports for actual outcomes.
An initial restricted-sandbox Edge attempt failed during `Page.enable`; the
isolated browser run outside that restriction completed.

Before hosted rollout, obtain exact named approval for the new migration and
matching checkout, read and financial-webhook functions, plus matching v2 policy
and customer UI artifacts. Rebuild the old v1 release preparations instead of
reusing their hashes. Review unfinished v1 orders; new reservations intentionally
return review rather than changing their contract or charging again. Recheck
PostgREST one-to-one contract quantity reads and run hosted test quantity/refund/
confirmation acceptance. This local milestone does not activate sales. The
inactive live Product/Price, disabled live webhook and independent launch controls
must remain as they are until separately authorised launch work.

The [five-player review kit](PROFILE-STARS-PLAYER-REVIEW-20261214.md) is ready;
actual player sessions and physical-device/owner acceptance remain outstanding.

Provider reference consulted: [Stripe Checkout line-item quantities](https://docs.stripe.com/payments/checkout/adjustable-quantity).

## Completed local checks

- 380 unit/function tests passed; the final focused collection/checkout checks also passed.
- Production build and scoped lint passed.
- 13 browser scenario groups passed, including actual SVG download, with two final screenshots at 1440px and 390px. Reflow checked at 320/390/768/1440px.
- Six disposable PostgreSQL scenario groups passed, including eight concurrent reservation connections.
- All eight permanent Solitaire design regression checks passed, with extra captures disabled.
- The optional-card test initially used a Windows path format Edge did not save to; using the native path fixed the harness, and the actual downloaded SVG was checked. No production service was touched.

[Desktop capture](evidence/profile-stars-collection-20261214/profile-desktop.png) · [Phone capture](evidence/profile-stars-collection-20261214/profile-phone.png) · [Browser report](evidence/profile-stars-collection-20261214/browser-checks.json) · [Database report](evidence/profile-stars-collection-20261214/database.json).
