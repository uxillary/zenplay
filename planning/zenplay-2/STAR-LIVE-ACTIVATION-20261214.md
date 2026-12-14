# £2 profile stars — live checkout activated

14 December 2026, **18:45 UTC / London**. The owner explicitly approved live payments for £2 profile stars only and instructed that no real purchase be made. The [prepared plan](STAR-ACTIVATION-CHECKS-20261214.md) was executed within that scope. **Checkout is now open at [Profile](https://playadfree.games/profile/). No real purchase, refund or Stripe Checkout Session was created by this activation.**

## Activated scope

- Profile stars only: **£2 per star, quantity 1–25 (£2–£50), one-time**, UK-resident adult authorised payers; cosmetic only.
- Only `profile_star_2_gbp` is live-qualified. All other support/collection offers remain unqualified; star TEST checkout remains off.
- Existing live Stripe product `prod_zenplay_profile_stars` and Price `price_1UmRRd6tBu6ZlnOPymrp3acX` are active. Price/currency/one-time/tax settings and the accepted v2 contract are unchanged. The product description no longer says checkout is disabled.
- Dedicated live webhook `we_1UljXx6tBu6ZlnOPP9Hv57zV` is enabled, preserving its exact URL, API version and eleven events. Other Stripe products/webhooks were not changed.
- Star and global server flags are true; database policy/delivery readiness and star live control are true. **Global database checkout was opened last**, after the published release and closed-checkout checks passed.

## Final checks and evidence

| Check | Result |
| --- | --- |
| Fresh recovery point | Encrypted backup `zenplay-20261214T183652632Z-39d629c0`, completed 18:36:58 UTC; PC and E: destinations verified, seven retained copies. [Backup evidence](evidence/star-activation-live-20261214/backup-before.json). |
| Restricted key | Fresh administrator-only server probe: Prices, Charges, Checkout Sessions and Payment Intents read checks all 200; public caller denied; no secret returned or provider write. Temporary verifier removed. [Credential evidence](evidence/star-activation-live-20261214/credential.json). |
| Stripe account | Charges/payouts enabled and details submitted; no currently due/past due/pending verification requirements or disabled reason. [Account readiness](evidence/star-activation-live-20261214/stripe-account-readiness.json). |
| Provider state | Post-enable GET checks confirm product/Price active and webhook enabled with exact expected configuration. [Provider evidence](evidence/star-activation-live-20261214/stripe-post-enable.json). |
| Published frontend | Exact frozen candidate uploaded without rebuilding; six public pages/service worker match reviewed hashes. Private noindex, 21-URL public sitemap, account sync, opt-in showcases and analytics-off settings preserved. [Public artifacts](evidence/star-activation-live-20261214/public-artifacts.json). |
| Before final opening | Both existing disposable accounts and public mobile Profile confirmed checkout unavailable. After environment arming, the database still rejected checkout with 503. One initial probe returned 502; follow-up real authenticated account probes both returned the expected disabled 503. No valid order was submitted. [Follow-up](evidence/star-activation-live-20261214/arm-recheck.json), [armed state](evidence/star-activation-live-20261214/armed.json). |
| After opening | Both disposable accounts report live star checkout available, with zero live/test ownership exposed. Public mobile Buy button remains disabled until the three required confirmations; £2–£50 selection and fresh consent on quantity change pass. Exact contract unchanged; invalid webhook signature rejected with 400. [Browser verification](evidence/star-activation-live-20261214/browser-open.json). |
| Financial preservation | **18 payments / 47 events / 4 confirmations; zero live payments.** Full financial-table fingerprints before/after match. No checkout API request during browser checks; those endpoints were blocked in the isolated browser and Buy was never clicked. [Final state](evidence/star-activation-live-20261214/final-state.json). |
| Existing qualification | The exact candidate's 400 tests, build/typecheck/SEO, five local PostgreSQL activation rehearsals and eight Solitaire checks were reused. The already accepted £10 TEST lifecycle was not repeated. |

[Complete verification](evidence/star-activation-live-20261214/verification.json). No migration or permanent backend function deployment, customer message, real payment/refund, paid service, Git commit or push occurred. The only temporary deployment was the approved credential verifier, subsequently removed.

![Published phone-width checkout; Buy was not clicked](evidence/star-activation-live-20261214/profile-checkout-phone.png)

## Exact release and recovery

- Deployment: `f2f0262d-331e-4bde-9c31-ef8a77c9e698`.
- Previous production deployment: `7fea5103-8068-43e5-aa1b-0425d7832326` (the approved public-showcase release).
- Frozen candidate SHA-256: `d4d80eb373a0d6e23f4a187076244e9c8a5dd0a73e8e970a29b2735b953559d7`.
- Executed plan SHA-256: `3383043ea7d68878c0e4dbab33c96b9f58820a12674c15b3e7bb21249aaf4d91`.
- Terms: `profile-stars-live-gbp2-20261214-v2`; full text SHA-256 `d27b362e2b8810c8de5918e6c8c9b51ed9891ccd7af70bd83ec3824a9cc5353d`.
- Exact [deployed source recovery](../../scripts/backup/recovery/deployed-live-stars-20261214.json) retains the source delta, artifact hashes and actual build flags. The provider browser setting `VITE_PROFILE_REVIEW_ONLY=false` is persisted; all other production/preview variables were preserved.
- Backup reporting now reads the database checkout state from its consistent snapshot instead of hard-coding false, so future backups can correctly describe an enabled snapshot. The verified pre-activation backup still correctly records checkout closed; no extra export was performed after activation.

To stop new orders, run the guarded **close** action with the approved plan hash, or the prepared [close-new-checkout.sql](evidence/star-activation-preparation-20261214/activation-plan/close-new-checkout.sql). Keep the financial webhook enabled to settle existing orders, refunds and disputes. Preserve payment/contract records. A frontend rollback is not a server checkout stop; never restore the earlier database over genuine financial activity.

```powershell
node scripts/activate-profile-stars.mjs close --approved=3383043ea7d68878c0e4dbab33c96b9f58820a12674c15b3e7bb21249aaf4d91
```

## Remaining verification

**A genuine live payment, signed provider delivery, customer confirmation and live refund have not been exercised.** The owner explicitly excluded a real purchase from this task. Do not create a session or charge merely to extend this evidence. Observe/reconcile the first separately authorised genuine purchase before claiming live end-to-end settlement. Existing owner device acceptance and TEST qualification remain accepted; broader roadmap gates are unchanged.
