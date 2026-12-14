# Hosted multi-star checkout qualification

Completed 14 December 2026. The owner explicitly approved the collection migration,
six payment functions, one £10 Stripe TEST purchase and refunds, with real payments
kept OFF. That scope is complete. No public frontend/policy publication, live
catalogue activation, paid service, real charge, commit or push occurred.

## Approved deployment

Applied only `20261214110000_profile_star_collection.sql` to the existing Supabase
project `lwdgvjyodnzmfcdrpsbl`, SHA-256
`5dcfdd385c1db48ba29a43b1c2145e6653fa81630caadc845150b6ba84d6db5e`.
The exact prepared transaction preserved historical payment fields, events,
contracts, confirmations, users/profiles, unrelated offers and global controls.
Its intentional v2 star-terms/catalogue changes leave every sales control OFF.
Both function installation and migration registration were confirmed. No broad
`db push` or other pending migration was executed.

Deployed only the approved snapshot
`62c6926103e4582819ce33f62d0dfc77e1cd5130a887fce03e06b44f434239e9`:
`create-support-checkout`, `read-commerce`, `stripe-support-webhook`,
`create-profile-checkout`, `read-profile-commerce`, `stripe-profile-live-webhook`
and their frozen shared dependencies. Existing/current unrelated local Profile,
settings, public-showcase and other work did not enter those deployments.

The live Stripe connector exposed only a live context. Provider test operations
therefore used the existing explicitly test-only CLI authorization, checked against
the established Uxillary account before every operator action. No replacement
account, API key, provider product/Price or service was created.

## One actual provider TEST order

The existing two allowlisted disposable accounts were reused. Only the star TEST
environment/database switches were temporarily enabled. The current local Profile
UI resumed the reserved five-star order on Stripe's hosted **Sandbox** form with a
published GB synthetic card, GB synthetic billing information and an undeliverable
`example.test` receipt address. No real funds moved or customer email was sent.

| Check | Observed result |
| --- | --- |
| Reservation/concurrency | Three simultaneous requests shared one five-star £10 order/session. One transient provider HTTP 502 was retried sequentially against that same reservation. A different quantity returned HTTP 409. |
| Stripe order | GBP 1,000 minor units, one existing £2 one-time Price, line quantity five, v2 terms and account/order association checked. |
| Payment/delivery | Actual signed authorization/capture/success handling granted exactly five stars, showing Emerald in Profile. |
| Confirmation | `at_payment` copy includes quantity five, £2 unit price, £10 total, frozen v2 contract and retained cancellation rights. Issued at verified-payment processing, before ownership delivery. |
| Save | Actual Profile download matches the hosted frozen confirmation byte for byte; SHA-256 `662a2630de7cab3db60cf74927e6f7805050df3dacbc897d83484c6072c2973b`. |
| Restoration | A fresh tab without checkout-return parameters restored Emerald/five stars and the confirmation without another reveal. Separate fresh SDK sign-ins/readers also restored account state. This is not a cleared-device or physical-phone claim. |
| £2 partial refund | Stripe accepted £200 minor units; hosted count fell from five to four, and the actual browser changed Emerald to Aquamarine. |
| Remaining £8 refund | Cumulative refund reached £10; hosted/browser count returned to zero, badge removed and order marked refunded. |
| Signed replay | Resent the original real-provider signed payment-success event after full refund; ownership remained zero and provider event IDs stayed unique. |
| Isolation | The other account could not read the order/confirmation; opposite-mode exact lookup returned 404; live counts stayed empty. Direct browser confirmation-table reads remained denied. |
| Preservation | All previous 17 payments, 43 events and old contracts/confirmations remained byte-for-byte equal after the test. Final totals: 18 payments, 47 events. Exactly one new test order, fully refunded, retained with its confirmation. |
| Closure | Star test switches OFF again, `starCheckoutAvailable:false`, no uncaptured authorization; all live switches/readiness/offer qualification OFF, live checkout HTTP 503. |

[Hosted provider reconciliation](evidence/star-collection-hosted-20261214/provider-reconciliation.json)
reports no discrepancies. The £2 and £8 refund commands use separate immutable
idempotency keys and check cumulative refunded amounts before writing. A completed
verification cannot be restarted to create another charge. Do not rerun `start`;
the accepted test lifecycle is complete.

## Evidence and recovery

[Evidence folder](evidence/star-collection-hosted-20261214/) contains the migration
preflight/applied reports, six-function deployment record, each lifecycle result,
frozen confirmation and actual download, byte comparison, provider reconciliation,
two inspected browser captures and disabled-live acceptance.

Final disabled acceptance checks passed for both disposable accounts, server-only
control-table denial, empty live ownership, live checkout 503, invalid live webhook
signature 400 and the public checkout-disabled/analytics-free support page.
The dedicated live Stripe subscription and staged inactive live Product/Price were
not activated or modified by this work. Financial event handling remains available.

Fresh encrypted PC/E: backups were verified before and after the rollout. The
completed-state backup is `zenplay-20261214T163412466Z-d1e0a86c`, with seven verified
external copies. This reuses the established recovery system, without repeating the
already accepted restore rehearsal or claiming provider runtime/secrets are backed
up as a running platform.

Accepted local preparation evidence remains in `star-sales-preparation-20261214/`:
384 application/function tests, seven disposable database groups including the exact
rollback/preservation wrapper, production build/SEO, 20 collection and confirmation
browser groups, and eight permanent Solitaire checks. New operator scripts passed
scoped lint. The fresh permanent Solitaire suite also passed all eight checks on
one isolated retry outside the restricted sandbox; the first attempt timed out at
`Runtime.evaluate` before its checks. Both attempts are retained in this evidence
folder. No game/card/shared styling was edited in this hosted task.

The first local operator attempt hit Node's restriction on TypeScript imports from
`node_modules` before any test order was created; importing workspace pure modules
only after matching their approved source hashes resolved it. Stripe iframe input
used supported sequential UI typing after clipboard-based filling could not focus
the embedded form. Neither issue created a second order. The seeded loopback
preview and both temporary browser tabs were closed after verification.

## What remains before real sales

Prepare the matching v2 customer Profile/policy release over the **current deployed
source**, preserving live account sync, indexing and analytics choices. Its actual
customer UI, owner/physical-device acceptance and outstanding G11/G12 decisions
remain separate; current local UI changes are not implicitly approved for public
deployment. Real player review is still unperformed. Explicit activation approval
is required before changing live readiness/qualification, product/Price activity,
webhook subscription or checkout switches. Real-money sales stay OFF as requested.

Recovery: close new checkout first, preserve issued contracts/confirmations and
financial history, and diagnose/retry financial events. Do not drop the additive
schema or restore an incompatible v1 reservation handler to undo this rollout.

Provider test values were checked against [Stripe's official testing guidance](https://docs.stripe.com/testing).

![Hosted five-star confirmation](evidence/star-collection-hosted-20261214/paid-profile.jpg)

![Refunded profile](evidence/star-collection-hosted-20261214/refunded-profile.jpg)
