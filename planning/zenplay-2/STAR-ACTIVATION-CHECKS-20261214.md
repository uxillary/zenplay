# Profile-star activation checks — prepared, payments OFF

**Executed update:** the owner subsequently approved this exact scope. Live checkout opened for £2 profile stars only on 14 December at 18:45 UTC. [Actual execution, verification and remaining no-purchase boundary](STAR-LIVE-ACTIVATION-20261214.md). The preparation snapshot below is preserved as the review record; its disabled-state and pending-approval wording is historical.

14 December 2026. The owner reported **“all looks good on my phone”** and requested final activation checks, explicitly keeping real payments off until approval. This records acceptance of the published Profile/policy phone review. No device model, browser or separate installed-app result was supplied. Broader roadmap gates are not closed by this scoped acceptance.

**Ready for activation review; not activated.** This preparation made no provider writes, hosted database/control changes, checkout sessions or public deployment. Live and test checkout remain closed. The first genuine live payment and its provider delivery remain unverified.

## Completed checks

| Check | Result and evidence |
| --- | --- |
| Owner phone review | Accepted by the owner's message above. [Published review checklist](PROFILE-POLICY-PUBLISHED-20261214.md). |
| Current production baseline | Deployment `7fea5103-8068-43e5-aa1b-0425d7832326`, including the subsequently approved collection hub, opt-in showcases and utility screens. Its exact [source recovery](../../scripts/backup/recovery/deployed-public-showcases-20261214.json) is the candidate's starting point. The older Profile-only release is not the rollback baseline. |
| All purchase locks | Published client review lock true; global/star/test-star environment switches false; database checkout, policy/delivery readiness and star-live controls false; no live-qualified offer. Authenticated checkout returns **503**. [Read-only preflight](evidence/star-activation-preparation-20261214/preflight.json). |
| Stripe catalogue | Existing live product and matching GBP 200 one-time Price are **inactive**. Dedicated live webhook is **disabled**, with the intended URL, API version and eleven event subscriptions. [Read-only Stripe snapshot](evidence/star-activation-preparation-20261214/stripe-read-only.json). |
| Secrets and handlers | Required server secret names present; digests match the exact Price and return URLs. Hosted checkout/reader/webhook active; invalid webhook signature rejected with **400**. Restricted key permissions/read checks reuse the accepted 04:51 UTC evidence; no temporary verifier was deployed during preparation. |
| Existing financial data | **18 payments / 47 events / 4 confirmations**, zero live payments and no unfinished star orders. Earlier successful £10 TEST purchase and £2 + £8 TEST refunds are retained evidence, not repeated. [Hosted qualification](STAR-COLLECTION-HOSTED-20261214.md). |
| Future frontend candidate | Typecheck, SSR/production build, SEO and **400 tests pass**. Accepted CSS and complete v2 contract are unchanged. Two focused browser groups at four widths pass, with no checkout requests; eight permanent Solitaire design checks pass. |
| Activation and emergency stop | Five disposable local PostgreSQL checks pass: premature opening rejected, unrelated offers rejected, staging stays closed, only stars can open, emergency stop preserves financial records. [Database evidence](evidence/star-activation-preparation-20261214/database.json). No production SQL executed. |
| Recovery | Existing encrypted PC/E: backup completed and verified at 17:14 UTC. It predates the later showcase publication; a fresh backup of the current database/source is a required execution step before activation. No redundant external export was made during this preparation. |

The future candidate removes the frontend review lock and changes the policy availability notice to **“Check Profile for purchase availability. Previewing a star costs nothing.”** Current sharing, account sync, privacy, indexing and analytics-off settings are preserved. The accepted commercial contract does not change. [Browser evidence](evidence/star-activation-preparation-20261214/browser.json), [candidate manifest](evidence/star-activation-preparation-20261214/candidate.json), [complete verification](evidence/star-activation-preparation-20261214/verification.json).

![Future policy availability notice at phone width](evidence/star-activation-preparation-20261214/activation-policy-phone.png)

## Exact scope for a later activation approval

Only optional **profile stars: £2 each, 1–25 per order (£2–£50), one-time**, for UK-resident adults authorised to use the payment method. Cosmetic only. Existing full 14-day refund promise, no cancellation waiver and accepted tax settings remain. Other support and collection offers remain unqualified for live checkout. No new migration, permanent backend deployment, replacement service or paid service is proposed.

| Target | Frozen identifier |
| --- | --- |
| Supabase project | `lwdgvjyodnzmfcdrpsbl` |
| Stripe account | `acct_1UbiSV6tBu6ZlnOP` |
| Product / Price | `prod_zenplay_profile_stars` / `price_1UmRRd6tBu6ZlnOPymrp3acX` |
| Dedicated webhook | `we_1UljXx6tBu6ZlnOPP9Hv57zV` |
| Offer / terms | `profile_star_2_gbp` / `profile-stars-live-gbp2-20261214-v2` |
| Future candidate SHA-256 | `d4d80eb373a0d6e23f4a187076244e9c8a5dd0a73e8e970a29b2735b953559d7` |
| Action-plan SHA-256 | `3383043ea7d68878c0e4dbab33c96b9f58820a12674c15b3e7bb21249aaf4d91` |

[Exact provider requests, hashes, destinations and ordered actions](evidence/star-activation-preparation-20261214/activation-plan/actions.json). The plan hash covers the JSON object before its `planSha256` field is added. Candidate artifacts are retained locally; they have not been deployed. Recheck the current baseline before executing. If production or the accepted contract has changed, reconcile that change and refresh the candidate rather than overwrite newer owner work.

## Execution order — only after explicit activation approval

1. Refresh provider/control/baseline checks and create/verify the existing encrypted backup at `C:/Users/trigg/AppData/Local/ZenPlayBackup/Backups` and `E:/ZenPlayBackups`. Include current account/progress/financial data and source/configuration recovery. Recheck the stored restricted key through the existing temporary server-side read-only verifier, then remove it. Global checkout stays closed.
2. Enable only the dedicated live webhook and verify its URL/version/events/status. Activate only the named product and GBP 200 Price. Remove the product description's stale disabled-checkout sentence; retain the price, currency, tax settings and one-time billing.
3. Set the star-specific live environment switch true and apply [stage-ready.sql](evidence/star-activation-preparation-20261214/activation-plan/stage-ready.sql). This qualifies only the star offer and marks the accepted policy/confirmation ready. **Global database checkout remains false.** Test-star switches remain false.
4. Publish only the frozen activation artifacts and persist `VITE_PROFILE_REVIEW_ONLY=false`, preserving the other production settings. Verify public policy, Profile, sign-in/live reads and current sharing. Keep database checkout closed throughout publication.
5. Set the global environment switch true while database checkout is still false; verify all prerequisites and frozen hashes. Apply [open-checkout.sql](evidence/star-activation-preparation-20261214/activation-plan/open-checkout.sql) **last**. This is the final opening action covered by the future explicit approval.
6. Observe the first genuine, separately authorised purchase: expected GBP quantity/amount, one provider order, signed success delivery, correct account stars, immutable full confirmation and independent restoration. A redirect alone is not delivery evidence. No purchase or live refund is authorised or performed by this preparation.

Before opening, a failure leaves global checkout closed. After opening, any uncertainty about money, delivery or account isolation triggers [close-new-checkout.sql](evidence/star-activation-preparation-20261214/activation-plan/close-new-checkout.sql), closing new reservations while preserving order/contract records. **Keep financial webhooks running** to settle existing orders, refunds and disputes. A frontend rollback alone does not stop server checkout; do not restore an old database over genuine financial activity.

## Remaining boundary

Owner activation approval is still required. Fresh execution-time backup/key/provider checks and live first-order evidence remain pending. This pack does not claim live end-to-end settlement, enable payment methods or authorise a real charge/refund. Do not repeat the already accepted TEST lifecycle merely to refresh evidence.
