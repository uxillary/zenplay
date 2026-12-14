# Live profile-star payments — operations and launch history

**Activated, 14 December at 18:45 UTC:** owner approved £2 profile stars only, with no real purchase. [Current release, controls, verification and emergency stop](STAR-LIVE-ACTIVATION-20261214.md). Star-only live checkout is open; product/Price and dedicated webhook enabled. Other live offers and star TEST checkout remain closed. Financial inventory is unchanged, with zero live payments. First genuine purchase/provider delivery remains unverified. The disabled/pending states below are historical snapshots superseded by this release.

**Current follow-up, 14 December:** published Profile/policy phone review is now owner accepted. [Final activation checks and exact star-only plan](STAR-ACTIVATION-CHECKS-20261214.md) supersede the earlier pending customer-UI/phone items below. All payment switches remain off; Stripe product/Price inactive and webhook disabled. Activation approval, execution-time refresh checks and actual live-order evidence remain pending. Historical credential/test evidence is retained below without repeating purchases.

14 December 2026. Credential setup is complete; live purchasing is not released. The subsequently approved [hosted star test and staged GBP 2 live Price setup](PROFILE-STARS-HOSTED-20261214.md) is now complete. Both star test switches were closed after verification; all live switches remain OFF and the live product/Price remain inactive. Use the existing Supabase Free project and Stripe account. This document does not authorise activation, new migrations, customer messages or spending.

## Verified now

- `STRIPE_LIVE_SECRET_KEY` is stored server-side and authenticates read-only requests for Prices, Charges, Checkout Sessions and Payment Intents. The Dashboard shows the intended four restricted permissions. Write permissions were reviewed, not exercised with a real charge/session.
- `ZENPLAY_LIVE_CHECKOUT_ENABLED` is exactly `false`. Database checkout, policy and contract-delivery controls are false; no live-qualified offer or live payment exists.
- The dedicated live webhook `we_1UljXx6tBu6ZlnOPP9Hv57zV` is disabled, points to `stripe-profile-live-webhook`, and subscribes to the intended eleven events. Its signing secret is already stored separately from test secrets.
- Both disposable accounts receive HTTP 503 for live checkout; live ownership excludes test purchases. Public support still says payments are unavailable and has no Cloudflare analytics beacon.
- No live provider write, real session, production migration, permanent function change, public frontend deployment or paid service was performed in this follow-up.

[Credential and hosted evidence](evidence/live-credential-20261214/). The temporary verifier was removed after use. Never copy the Stripe key into chat, source, browser configuration or backup documentation.

## Finish before activation

| Work | Completion evidence |
| --- | --- |
| Final product | Accept actual profile-star presentation, evolution thresholds, repeat-purchase and refund/dispute semantics. Meadow remains the earlier plumbing pilot. Newer local star work is preserved, not treated as deployed or accepted by this credential check. |
| Hosted star implementation — complete | Named migration applied and the actual provider test lifecycle passed: repeat purchase, replay, partial/full refunds, dispute win and isolated account restoration. See the linked hosted report. |
| Live catalogue staging — complete | GBP 2 one-time live Price created and mapped, with product/Price inactive. Only activate/qualify that offer after separate release acceptance. A stored key or Price mapping alone cannot qualify it. |
| Published customer information — complete | The matching [payment policy](https://playadfree.games/profile-stars/terms/) and [privacy notice](https://playadfree.games/privacy/) are published, effective 14 December 2026. Approved £2, UK/adult scope and full 14-day refund promise without a cancellation waiver are retained. |
| Durable confirmation — hosted foundation verified | Exact accepted terms and full order facts freeze before delivery in the payment transaction. Save/Print UI, rollback/retry and isolation passed locally; the approved hosted migration/readers and three existing historical TEST copies passed. Public customer Profile UI and owner acceptance remain before live release. |
| Owner acceptance | Finish the relevant actual phone/purchase presentation checks, operational acceptance and explicit live activation approval. Do not change a live switch merely because technical checks pass. |

Contract confirmation must be prompt and no later than supply begins; a manual email sent later cannot be assumed to satisfy that timing. The [policy and automatic confirmation implementation](PROFILE-STAR-POLICIES-CONFIRMATION-20261214.md) passes local database and actual browser checks: complete frozen account copy before star delivery, Save/Print, older-order lookup and refund/account isolation. The owner approved its named migration, two readers and policy-only publication; these are complete. The complete accepted V1 terms remain unchanged. Customer Profile UI release and owner acceptance are still required before marking `contract_delivery_ready` true. All readiness and checkout flags remain false. [GOV.UK online selling guidance](https://www.gov.uk/online-and-distance-selling-for-businesses/online-selling).

## Receipt, refund and support operations

The implementation supplies the verified account email using `payment_intent_data.receipt_email`. Stripe documents that this requests a live receipt independently of the shared successful-payment toggle. Leave unrelated Uxillary account settings alone. Refund receipts can be sent manually in Stripe after checking the refund and recipient; a future email send needs an explicit user instruction. The earlier owner-confirmed test receipt delivery is accepted evidence and need not be repeated. [Stripe receipt guidance](https://docs.stripe.com/receipts).

Use `support@adamj.link`, which forwards to the owner's Proton inbox. Acknowledge within two working days, aim to decide within five after enough information, and submit an approved refund within five; legal deadlines take priority. For each request, privately match account/order, paid amount and current Stripe/ledger state. Never ask for card details, passwords or sign-in codes. Refund only the correct payment through the original method, confirm the signed event updates ownership, and retain the case under the approved retention policy. No support service subscription is needed.

## When activation is separately authorised

Verify the accepted catalogue, deployed code, policies, contract delivery and current free backup/recovery state first. Enable the dedicated live webhook and verify delivery before opening purchases. Only then may separately approved server/database/offer controls open checkout. Once any real payment exists, keep financial webhooks running even when new checkout is switched off, so refunds and disputes continue to update ownership.

If payment or delivery becomes uncertain, turn new checkout OFF, keep the financial webhook processing, check provider/ledger facts, and resolve the order before inviting a retry. Never delete financial facts to repair an entitlement. Keep recovery secrets separate from the encrypted PC/HDD copies. No paid service is required by this runbook.
