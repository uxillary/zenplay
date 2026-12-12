# ZP11 test-mode payment verification — follow-up

Initial discovery was read-only. The explicitly approved hosted follow-up below applied the two payment migrations and configured test-only infrastructure on the existing services. No live payment or public checkout has been enabled.

**Subsequent owner direction:** the owner explicitly chose to reuse the existing Supabase project and Stripe account rather than provision replacement services. The earlier exclusion policy below describes discovery, not a permanent prohibition. The selected [verification target](payment-verification-target.json) permits payment-only setup on that database, with dedicated test-account access and explicit provider test-mode records. No live charge or public checkout is authorised. The unrelated ZP09 continuity migration remains outside this payment-only plan.

## Approved hosted work now completed

The owner separately and explicitly approved the two exact payment migrations, overriding the earlier production restriction for those files only. Both applied to `lwdgvjyodnzmfcdrpsbl`: `20261004090000_create_support_payment_ledger.sql` and `20261211100000_commercial_foundations.sql`. No continuity migration or public frontend deployment was performed.

The owner then approved the three named payment functions, server-only test secrets/configuration, two disposable allowlisted users and test-mode webhook/payment verification on the existing services. `create-support-checkout`, `read-commerce` and `stripe-support-webhook` are deployed. Existing profiles/accounts were preserved. Provider mode is explicit on financial rows; user-facing payment endpoints accept only the two dedicated test-user UUIDs. Other accounts are denied.

**37 real PostgreSQL assertions passed** (19 ledger/RLS and 18 commercial/ownership). Each fixture suite ran inside a forced rollback subtransaction through the hosted SQL connection because the CLI's Docker-based pg_prove runner is unavailable. Existing account and profile content hashes matched before/after. No fixture rights approvals or entitlements persisted. See [hosted evidence](evidence/zp11-hosted/db-verification.json).

Stripe uses **the existing Uxillary account's test mode**, `acct_1UbiSV6tBu6ZlnOP`, not the separate Uxillary sandbox. The live catalogue has an **inactive** `prod_zenplay_support` without a default Price or checkout link. Its separate test counterpart has verified active, one-time GBP 200/500/1000 Prices with `livemode=false`. The owner stated ZenPlay does not currently collect VAT/sales tax/GST; automatic tax and registrations remain unchanged.

Authenticated hosted reads, invalid offer/client amount rejection, anonymous denial, disallowed-origin denial and real raw-ledger RLS denial passed. All 313 application/function tests, lint, production build and the eight-check permanent Solitaire design regression passed.

The owner approved the final CLI consent after its team-access warning. CLI identity confirms **only Test mode — Uxillary**, account `acct_1UbiSV6tBu6ZlnOP`; no live environment is authorized. Test webhook `we_1Ulcwq6tBu6ZlnOPUdA8onxj` points to the deployed `stripe-support-webhook`, uses the pinned API version and the nine supported event types. Its generated signing secret was passed directly to Supabase's server secret store without printing it. An invalid signature receives HTTP 400 from the actual hosted handler.

The owner saved the persistent test key directly in Supabase's server secret store. Real hosted verification now passes:

| Check | Observed result |
| --- | --- |
| Checkout initiation | £2, £5 and £10 sessions match trusted one-time GBP Prices; all `livemode=false` |
| Hosted card success | Stripe test card succeeds; signed PaymentIntent and Checkout events confirm the £2 ledger record |
| Browser initiation/cancellation | ZenPlay opens hosted £5 Checkout; Back returns to ZenPlay with an honest no-confirmation message |
| Trusted success return | A subsequent £2 Checkout returns to ZenPlay; awaiting confirmation changes to Payment confirmed only after the authenticated ledger read |
| Decline | Stripe insufficient-funds test card displays its error; signed failure event marks the £10 payment failed |
| Partial/full refund | Two £1 test refunds move £2 through `partially_refunded` to `refunded` |
| Dispute | £10 test dispute opens, suspends payment, then documented winning evidence closes it `won` and restores `paid` |
| Duplicate/out-of-order delivery | Resending the original real Checkout success event after refund leaves one immutable receipt and status `refunded` |
| Expiry | Unpaid £5 sessions explicitly expire and signed events mark them cancelled |
| Restoration/isolation | Fresh SDK sessions restore A's ledger; B has zero payments/entitlements; raw browser ledger reads remain denied |
| Receipt | One manual £2 test receipt sent to the owner-provided inbox; Dashboard records 11 Dec 23:33; hosted receipt opens with the correct item/amount. Owner confirmed inbox receipt and that the link opens correctly; see receipt evidence below |

See [final provider/ledger facts](evidence/zp11-hosted/final-verification.json) and [partial-refund confirmation](evidence/zp11-hosted/partial-refund-confirmed.json). No real money moved. Test cards/evidence follow [Stripe's testing documentation](https://docs.stripe.com/testing). Support purchases grant no cosmetic; real paid-cosmetic lifecycle acceptance awaits a separately qualified pilot. Its server ownership/revocation rules passed the rolled-back PostgreSQL tests; no saleable pilot or persistent fixture entitlement was introduced.

## Environment and remaining gates

- Supabase `zenplay`, `lwdgvjyodnzmfcdrpsbl`, remains the existing production-labelled database. This is **shared infrastructure with test-user and provider-mode isolation**, not a physically separate test database. Only the two approved payment migrations and named functions/configuration were changed.
- Stripe `acct_1UbiSV6tBu6ZlnOP` has both modes; the verification CLI authorization permits **test only**. No live key, charge, Price or checkout link was used. The separate sandbox remains unused, as requested.
- The two disposable users remain allowlisted for owner review. Their random credentials are only in ignored local state; server keys are never sent to the browser. Immutable test financial facts remain explicitly `provider_livemode=false`.
- The real-service preview runs on `http://localhost:5173/support/` using IPv6 loopback. An unrelated app already owns IPv4 `127.0.0.1:5173`; it was left running. Test return URLs now use `localhost`. The initial API-created sessions had IPv4 returns; subsequent browser success and cancellation verified the corrected end-to-end ZenPlay returns.

G11 remains open. Seller identity/support address, final tax/territory/pricing and refund/digital-rights terms, final shared receipt settings, periodic reconciliation/operations, owner/device acceptance and any real cosmetic qualification remain release work. Existing offline/free-game evidence remains applicable; no new physical-device or real offline-network claim is made. Dispute loss and paid-entitlement revocation are covered by handler/SQL tests, not a fabricated cosmetic sale. Live checkout stays disabled and no public frontend was deployed.

## Receipt email follow-up

The owner authorised sending one manual test receipt to their provided real inbox. Stripe's test Dashboard records the successful payment receipt send at **11 December, 23:33** for receipt **1075-8675**; the hosted receipt was inspected and shows the correct £2 amount, ZenPlay support test line item and test Visa ending 4242. The owner confirmed that the email arrived and the receipt opens correctly. The manual test-receipt delivery check passed. The recipient address is omitted from repository evidence. See [receipt-email.json](evidence/zp11-hosted/receipt-email.json).

The receipt says **Uxillary**, links to `adamj.link` and shows `support@adamj.link` plus the account's existing phone number. The owner subsequently explicitly approved these existing seller/support details for ZenPlay. Read-only account verification confirms **Adam Johnston**, GB individual business, trading as Uxillary; public support postal address, phone, email, website and `ADMJSKI` descriptor are populated. No shared Stripe setting was changed. Local `.env.local` and `.env.example` now configure `VITE_PAYMENT_SELLER_NAME="Adam Johnston trading as Uxillary"` and `VITE_PAYMENT_SUPPORT_EMAIL=support@adamj.link`; no checkout flag was added. The browser preview displays both correctly. The existing Stripe support address is retained at Stripe rather than duplicated in repository evidence.

**Policy drafts now prepared for owner review:** [privacy/payment retention](ZP11-PRIVACY-DRAFT.md) and [refund/support](ZP11-REFUNDS-SUPPORT-DRAFT.md), using the approved existing Uxillary details. The [D1–D6 decisions](ZP11-OWNER.md#policy-draft-decisions) cover retention, support targets, goodwill refunds, measurement/bases and supplier/publication facts. They remain unpublished and ineffective; matching retention operations are not implemented by drafting text. The existing [adamj.link privacy notice](https://adamj.link/privacy) describes that website's analytics/preferences/contact form, not ZenPlay's Supabase/Stripe processing. It is not substituted for the new draft. No fresh seller/contact details are needed. Automatic live receipt settings and other G11 release gates remain separate. No public frontend was deployed; live checkout remains disabled.

[Stripe documents](https://docs.stripe.com/receipts) that test payments do not trigger automatic receipt emails; manual test receipts are the supported check. Its Customer emails page explicitly hides settings in test mode because they affect the live integration. The live Successful payments/Refunds toggles were not changed or certified. Their final configuration and production acceptance remain part of the separate live release gate; passing the manual test send does not enable live checkout.

## Local preparation

- Official Stripe CLI 1.56.3 downloaded into ignored `node_modules/.cache/zp11-tools/`; its Windows release archive SHA-256 was checked against Stripe's published Windows checksum list. Existing Supabase CLI 2.118.0 is reused.
- The two previously unapplied migrations shared version `20261211090000`. Commerce now has unique local filename `20261211100000_commercial_foundations.sql`; continuity keeps its original version. No remote history has been rewritten. Before any apply, inspect the selected test project's migration history and dry run the exact plan with vault changes excluded.
- `scripts/payment-test-environment.mjs` rejects shared-service targets unless explicitly approved with test-user/mode isolation, rejects live keys and duplicate migration versions. Helpers check test-only CLI identity and pass explicit references.
- All 16 focused payment/catalogue tests passed after the migration rename. Guard tests are separate from the existing application test glob.

## Re-running the approved preview

`node scripts/preview-hosted-payments.mjs` starts the loopback real-service preview with disposable account A. It requires the existing authenticated CLI and ignored test-user state. Only the public Supabase key and that disposable user's short-lived session reach the browser. `node scripts/verify-hosted-payment-lifecycle.mjs inspect` reads current provider/ledger facts. Mutation scenarios are explicit, test-mode guarded and repeat-safe; do not run migrations again or enable live mode. Original screenshots remain in `evidence/zp11/`; provider evidence is separate in `evidence/zp11-hosted/`.

## Approved policy choices and analytics follow-up

The owner adopted D1 retention periods, D2 two-working-day acknowledgement/five-working-day refund decision and submission targets, and D3 14-calendar-day full goodwill refunds without processing-fee deductions. Statutory rights/deadlines take priority. Both drafts remain unpublished. At this policy-drafting stage no retention migration or erasure had been performed; the separately approved 12 December implementation is recorded below.

The owner explicitly instructed disabling Cloudflare analytics. Pages injection tag/token were cleared for project `zenplay`, preserving its environment and deployment. The deployed files still contained the old beacon; the owner then approved the necessary rebuild and routine development. Rebuild `60a02c3d-15e2-4abc-8613-c29e96a10795` uses the currently published commit `7ba88b7`, with analytics fields empty and checkout mode unset. It completed successfully. Fresh homepage/profile/support responses no longer contain the analytics beacon, and the public browser confirms zero analytics script tags and a disabled checkout button. Evidence is in `evidence/zp11-hosted/analytics-rebuild.json` and `analytics-final.json`. This is the subsequently authorised exception to the earlier no-public-frontend-deployment instruction; earlier statements describe the payment setup stage. Local uncommitted drafts/payment changes are not part of that rebuild. Live checkout remains disabled.

## Approved retention follow-up — 12 December

The owner confirmed Proton receives `support@adamj.link`, payments will be 18+ and UK-only initially, and separately approved the tested retention migration/deployment/schedule. `20261212090000_payment_retention.sql` is applied, the compatible webhook is deployed, both purpose-checked disposable accounts are registered for first review on 11 January 2027, and `zenplay-commerce-retention` is active at **03:17 UTC daily**. Provider review, holds, activity checks and service-only access guard deletion/unlinking. The job does not delete Auth users and runs only while the project is active.

The final 38 retention SQL assertions passed in a forced rollback; 315 application/function tests, lint/build and the deployed signed event replay passed. Final verification also corrected maintenance to preserve review markers for existing users without payments (`20261212093000_preserve_retention_subject_reviews.sql`); both registrations survive a maintenance run. Initial/final dry-runs and test-only maintenance found zero eligible actions. All six payment rows, 13 events and existing profiles are preserved; test-user sign-ins changed only expected authentication timestamps, with no ordinary-account updates or account-deletion audit events during verification. See [operations and limitations](ZP11-RETENTION.md) and its linked hosted evidence. Proton case cleanup/provider review/recovery arrangements remain operational work; payment age/residence enforcement remains a pre-live requirement. No policy/public frontend deployment or real charge accompanied this retention setup. Live checkout remains disabled.


## Payment eligibility and recovery follow-up — 12 December

The owner asked to continue the 18+/UK controls and queried the need for 18+. This is an initial adult-payer business policy, not a gambling requirement; free games are unchanged. Explicit unchecked declarations are validated server-side with a version/time retained in Stripe metadata. Required billing details and guarded manual capture permit only a matching GB card authorization; foreign/missing-country/non-card authorizations are cancelled without capture. Hosted GB capture and US rejection passed, including a US-issued card with GB billing; missing/underage/foreign/unauthorised requests create no ledger rows. The compatible test webhook subscriptions and functions are deployed. No production database migration, live key, account-wide Radar rule, paid service or public frontend deployment was introduced by this follow-up. Local UI checks passed across responsive sizes, with fresh screenshots in `evidence/zp11-eligibility/`; all eight permanent Solitaire design checks pass. See [eligibility and evidence](ZP11-PAYMENT-ELIGIBILITY.md) and [recommended backup/recovery setup](ZP11-BACKUP-RECOVERY.md). The owner subsequently rejected Pro and paid backup services. The current recommendation is the [£0 recovery plan](ZP11-BACKUP-RECOVERY.md): Supabase Free, manual encrypted exports to existing storage and a basic checked restore before relying on recovery for real payments. Paid backup products and complex automation are not free-game release gates. Policies remain unpublished; live checkout remains disabled.


## Installed PC/HDD backups — 12 December

The owner authorised the £0 local backup setup and selected external HDD E:. Encrypted consistent snapshots, authenticated manifests and verified second copies are installed; a native Windows job runs at 03:45 local time with missed-run catch-up while the owner is signed in. Seven latest verified copies are retained, with a 30-day maximum when each drive is available. The actual scheduled action passed. Restoring the external copy into a temporary loopback-only PostgreSQL database matched all 45 tables, including four accounts, one profile, ten test payments and eighteen events; RLS/browser-denial checks passed and temporary plaintext was removed. Portable-key, wrong-key, tamper, forged-manifest, wrong-volume and cleanup-boundary checks passed. [Runbook and evidence](ZP11-BACKUP-RECOVERY.md). The portable recovery key must be saved separately by the owner. Provider runtime/settings/secrets need reconfiguration during a real platform recovery; later erasure/hold decisions must be reapplied before exposing restored data. No paid service, production migration or public frontend deployment was used; live checkout stays disabled.
