# Hosted profile-star verification and staged live Price

**Subsequent Solitaire follow-up, 14 December:** the owner authorised repairing the separate regression failures. The permanent eight-check design suite and the production Solitaire/Heritage browser acceptance now pass after test-harness readiness/isolation fixes; all approved game/card code is preserved. [Current results and remaining owner/device boundary](SOLITAIRE-REGRESSION-20261214.md). The failed attempts recorded below remain historical evidence.

Completed 14 December 2026. **Live checkout remains disabled. No paid service or public frontend deployment was added.** The owner explicitly approved the named migration, six payment-function updates and testing with the two existing allowlisted disposable users. This closes the hosted star test and live catalogue setup tasks; it does not approve live sales or close other release gates.

## Hosted schema and deployment

Applied only [20261214090000_profile_star_quantity.sql](../../supabase/migrations/20261214090000_profile_star_quantity.sql) to `lwdgvjyodnzmfcdrpsbl`, with SHA-256 `541aa08c21e23ac53d868e1d125184ba9e4396cecaf36b8720e663a928deb61f`. The operator never runs a broad `db push`. Its transaction verified existing financial/account/offer records stayed unchanged. The preflight had 13 prior test payments, 29 events and zero live payments. [Applied report](evidence/profile-stars-hosted-20261214/migration-applied.json).

Deployed `create-support-checkout`, `read-commerce`, `stripe-support-webhook`, `create-profile-checkout`, `read-profile-commerce` and `stripe-profile-live-webhook` from a fixed local source snapshot, with hashes recorded in [deployment evidence](evidence/profile-stars-hosted-20261214/hosted-setup.json). No continuity migration, Garden offline receipt function or public frontend was deployed as part of this work.

Separate test/live star controls, reservations, full-ledger counts and immutable per-order contracts now exist remotely. All live offer qualifications and global checkout/policy/contract-delivery controls stay false. The global and star live environment switches stay false. The test star switches were enabled only for verification and are now **both OFF** again; historical ownership/order reads and refund/dispute processing remain available.

## Actual Stripe test lifecycle

Three real Stripe **test-mode** Checkout sessions were completed through the existing local Profile UI and Stripe-hosted sandbox form, using published synthetic cards and GB billing details. No real funds moved. [Provider reconciliation](evidence/profile-stars-hosted-20261214/provider-review.json).

| Scenario | Observed hosted result |
| --- | --- |
| First and repeat purchase | One star, then two stars; Profile evolved from Amber to Rose Quartz. Each confirmed £2 payment added exactly one. |
| Concurrent requests/retry | Three requests shared one unfinished reservation/session. Some simultaneous calls returned a transient hosted 502; an ordinary sequential retry resumed that same order, consistent with Stripe's in-flight idempotency-key behaviour. The first strict all-responses-success test attempt failed before recording its HTTP status; later attempts recorded the transient 502 and passed the retry checks. No duplicate order or extra charge resulted. |
| Partial refund | £1 refunded on the first £2 test payment; only its star was suspended, reducing two to one. |
| Full refund | Full £2 refund of the second order reduced one to zero. |
| Success-event replay | Actual signed provider success events resent after refunds; count stayed zero, and provider event IDs remained unique in the ledger. |
| Dispute/recovery | The third test card generated a real sandbox dispute. Its signed event suspended the star; provider test `winning_evidence` and the signed dispute-close event restored exactly one. A subsequent full test refund returned the count to zero. |
| Isolation/restoration | Repeated fresh authenticated reads restored the correct account count; the second allowlisted account saw none of these orders/contracts/stars. Live reads remained empty throughout. Browser roles cannot directly call the service-only count function or read contract tables. |
| Contract copy | The actual Profile download contained quantity 1, GBP 2, current payment status, frozen version/hash, seller details, full purchase/refund/support/privacy wording and retained cancellation rights. [Saved TEST order](evidence/profile-stars-hosted-20261214/test-order-confirmation.txt). This is test download acceptance, not proof that final live contract-delivery obligations are fulfilled. |
| Final state | All three test orders retained; first partially refunded, other two fully refunded; no uncaptured authorisations; verified count zero. Prior 13 payments and 29 events remain unchanged. |

The final actual browser read showed zero stars, no owned badge and “New star purchases are currently unavailable.” The temporary seeded localhost preview and its test tab were closed. [Actual two-star Profile capture](evidence/profile-stars-hosted-20261214/two-stars-profile.jpg), [final test report](evidence/profile-stars-hosted-20261214/finish-3.json).

## Live catalogue staged, unavailable for sale

The owner authorised the £2 live Price setup. Created only the ZenPlay star catalogue entry in the existing Uxillary live account `acct_1UbiSV6tBu6ZlnOP`; unrelated products/settings were left alone.

- Product: `prod_zenplay_profile_stars`, **inactive**.
- Price: `price_1UmRRd6tBu6ZlnOPymrp3acX`, **inactive**, GBP 200 minor units, one time, quantity one per checkout, no recurring component.
- Lookup key: `zenplay_profile_star_gbp_200_v1`.
- Supabase mapping: `STRIPE_LIVE_PRICE_PROFILE_STAR_2_GBP` stored server-side.
- No automatic tax or tax subscription enabled; the owner's existing not-VAT-registered decision is retained.
- Dedicated live webhook remains disabled at the existing endpoint, with eleven events and API version `2026-11-18.endive`. No live session, real charge or payment link was created.

[Catalogue evidence](evidence/profile-stars-hosted-20261214/live-catalogue.json). Before a separately authorised launch, the staged product/Price would need activation alongside the other independent release controls. Merely storing this mapping cannot open checkout.

## Verification limits and remaining launch gates

Passed **370 unit/function tests**, eight local database scenarios, scoped operator lint and the production build. Hosted acceptance reconfirmed explicit HTTP 503 for live checkout for both users, zero live payments/ownership, no qualified live offer, invalid-signature rejection and the public checkout-disabled/analytics-free page. [Hosted report](evidence/profile-stars-hosted-20261214/hosted.json), [unit log](evidence/profile-stars-hosted-20261214/unit.log), [build log](evidence/profile-stars-hosted-20261214/build.log).

The permanent Solitaire browser suite was attempted twice and **did not pass**: first it timed out waiting for a drag layer; the isolated rerun passed the three drag scenarios but encountered an empty page during the appearance-dialog viewport check. No Solitaire or shared styling change was made here, and no full regression pass is claimed. Both [first](evidence/profile-stars-hosted-20261214/solitaire-attempt-1.log) and [second](evidence/profile-stars-hosted-20261214/solitaire-attempt-2.log) logs are retained. This remains a separate browser/release verification issue; no broad game repair was added to payment setup.

The pre-migration backup succeeded after an earlier scheduled failure; the refreshed completed-state encrypted PC/E: backup is `zenplay-20261214T052754531Z-d7f420e9`, with seven verified external copies. [Backup report](evidence/profile-stars-hosted-20261214/backup.json). No new paid backup or email service was introduced, and the earlier restore rehearsal is not claimed to have been repeated here.

Remaining before live sales: final product/physical-device acceptance; publish the matching customer policies; complete and verify the live durable-confirmation delivery path; resolve the outstanding release/browser checks; and obtain explicit activation approval. Keep every live flag false, the offer unqualified, product/Price inactive and live webhook disabled until that launch work is accepted. Once real payments exist, financial webhooks must stay running even if new checkout is switched off.

Sources consulted for the provider test cards/dispute evidence and Price semantics: [Stripe testing](https://docs.stripe.com/testing), [Stripe Prices](https://docs.stripe.com/api/prices/create). No repeated receipt email was sent.
