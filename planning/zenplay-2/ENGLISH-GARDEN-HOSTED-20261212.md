# English Garden — GBP 4 hosted test delivery

12 December 2026. The owner selected **£4 once** for this type of collection and
approved proceeding with the prepared hosted test setup. This supersedes the
earlier £6.99 proposal. It authorises the scoped test migration, test product/price,
two test-function updates and test purchase/refund; it does not activate live sales.

## Delivered

- English Garden is **GBP 400 minor units** throughout the current artwork
  preview, purchase UI, server offer, new database offer/reservation and Stripe
  TEST Price. Its test terms version is `english-garden-gbp4-test-20261212-v1`.
  Historical proposals/evidence remain separately recorded.
- The existing encrypted PC/E: backup completed at **06:40 UK time**. Only
  `20261212130000_english_garden_test_bundle.sql` was then applied, with its revised
  £4 SHA-256 `bb8281717625a61bfd464f7de9949c6c00800d848c0dcb28fa992b56fd7e3afb`.
  The transactional account/financial/offer preservation checks passed. Before
  and after migration: **12 payments, 24 events, zero live payments**.
- Created one Stripe TEST product and one one-time GBP 4 TEST Price. Set the new
  test Price/enable setting and deployed only `create-support-checkout` and
  `stripe-support-webhook`, with the Garden switch off during deployment. Existing
  test account restrictions, GB capture controls and separate disabled live
  infrastructure remain in place. No public frontend was deployed.

The existing free/earned appearances, card faces/geometry, saved hand and
accessibility remain independent from the purchased back, table and profile frame.
Meadow, profile stars, support prices and unrelated current work were preserved.

## Actual hosted acceptance

The local-only frontend connected to the existing hosted services and disposable
account. Actual Stripe-hosted TEST Checkout, using a synthetic test card and GB
billing, accepted **£4** and the guarded manual capture succeeded. Three concurrent
requests resumed the same open session; the database contained one Garden payment.
Signed events granted ownership, the UI equipped all three components, a reload
restored the choice, an independent browser restored/equipped the same account,
and another account could not see or own this purchase. Already-owned Checkout
returned HTTP 409. The actual hand, saved settings and earned record were compared
and remained exact through purchase/equip.

The **full GBP 4 provider test refund completed** and signed events removed
ownership. Both independent browsers displayed the saved free appearance despite
an account-scoped stored Garden selection. Replaying the genuine signed payment
success event retained one event row and did not regrant the bundle. All **12 prior
payments and 24 prior events** matched the private pre-test baseline exactly.
Only one Garden test payment was created; it remains in the ledger as refunded.

A test receipt was generated. No manual receipt email was sent or inbox delivery
claimed. No real money was taken.

### Verification correction and boundary

The initial browser run passed payment/resumption, equipment, preservation and
two-browser restoration. The refund was successfully submitted, but its verifier
incorrectly expected a `livemode` field on the refund response. That check was
corrected to bind the refund to the already verified TEST charge/intent, amount
and currency. Read-only provider/ledger inspection confirmed the full refund, and
a completion run verified two-browser revocation, signed replay and historical
preservation **without creating another payment**.

The initial verified appearance stayed equipped on disconnect before the refund.
Because the first browser process closed on that assertion, its same-session
offline/reconnect transition after refund was not repeated against the hosted
service. The local six-group browser suite separately covers that transition;
do not describe it as a completed hosted check. Durable offline ownership after
restart is still unimplemented and remains necessary before selling installed
in-game decoration on an offline promise.

## Evidence and checks

All new evidence is in `evidence/english-garden-hosted-20261212/`:

- [Applied migration and fresh backup](evidence/english-garden-hosted-20261212/migration-applied.json)
- [Provider test setup](evidence/english-garden-hosted-20261212/hosted-setup.json)
- [Refunded provider/ledger state](evidence/english-garden-hosted-20261212/ledger-verify-refunded.json)
- [Signed replay, two-browser revocation and baseline preservation](evidence/english-garden-hosted-20261212/hosted-final.json)
- [Ten local PostgreSQL groups at GBP 4](evidence/english-garden-hosted-20261212/reservation-db.json)
- [Equipped desktop offer](evidence/english-garden-hosted-20261212/hosted-equipped-desktop.png)
- [Actual equipped phone game](evidence/english-garden-hosted-20261212/hosted-game-phone.png)
- [Refunded phone view](evidence/english-garden-hosted-20261212/hosted-refunded-phone.png)

Actual desktop/phone captures were inspected. The capture retains the then-current
“proposed price” wording; the current local copy now reflects the owner's selected
£4 price. This copy correction was not a public deployment.

The full suite passed **355 tests**, including hosted activation/price guards.
All ten PostgreSQL groups, full/focused lint and eight permanent Solitaire design
groups pass. The production build passes; an initial transient type mismatch in
concurrent profile-star work was resolved in those current files before the
successful build, without changes to that feature by this delivery. The existing
eight-game browser suite passes, including responsive controls, persistence,
offline reload/play and the offline catalogue; it produced no extra captures.
SEO/worker checks pass with a 386-entry precache, as do the Garden production
guards (both development routes return 404 and the pilot is absent from browser
assets). [Game browser checks](evidence/english-garden-hosted-20261212/gameplay/checks.json) ·
[Production guards](evidence/english-garden-hosted-20261212/production/production-guards.json) ·
[Solitaire design checks](evidence/english-garden-hosted-20261212/solitaire/results.json).

## Current operation and next work

The new offer is qualified only for the restricted test pilot. Live checkout and
live offer qualification remain **OFF**. No paid infrastructure, public offer,
commit/push/merge or public frontend deployment was added.

Run `node scripts/preview-hosted-garden.mjs` to inspect the existing disposable
account locally. The verification purchase has been refunded, so it correctly
shows no current Garden ownership. The original local simulator remains available
through `scripts/preview-garden-purchase.mjs`. A completed/refunded pilot must not
be charged again merely to rerun verification: use the read-only ledger inspector
and `scripts/verify-hosted-garden-final.mjs` for refunded ownership/replay checks.

Before a public commercial offer: implement and accept durable verified offline
ownership, settle commercial artwork/product qualification, publish the complete
purchase/refund/support information and durable confirmation, and obtain the
separate live release approval. The £4 price decision is already accepted and
does not need to be requested again. Earlier physical-device/visual gates remain
independent.
