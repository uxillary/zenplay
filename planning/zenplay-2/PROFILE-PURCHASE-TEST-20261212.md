# Profile purchase test delivery — 12 December 2026

The owner authorised one cosmetic-only profile purchase end to end in test mode. **Meadow profile frame** is an original CSS border around the private profile initial. **£1.99 is a provisional test price**, not an approved live offer. It changes no game rules, hints, rewards, earned equipment, card artwork, scores or saves.

## Delivered

- Profile preview, adult/UK declarations, test Checkout, Equip, standard appearance and account restoration.
- Existing hosted Checkout, guarded GB capture, signed webhook, ledger and entitlement projection reused. One test Stripe Product/Price and one server-only catalogue row added; two existing handlers updated. No schema migration, paid service or public frontend deployment. Disposable-account allowlist and live key/event rejection preserved.
- An account-scoped equip preference cannot prove ownership. Signing out, changing accounts, going offline or failed verification clears the verified appearance. Reconnect, focus and a visible-page 60-second refresh recheck ownership. Each device equips separately after online verification.
- Existing refund/dispute projection removes access for any refund or open/lost dispute; a won dispute restores only when no other blocker remains.
- Pilot UI requires development mode plus the explicit test environment. Production builds hide it; public checkout remains disabled, cloud sync deferred and analytics off.

## Verified

| Check | Result |
| --- | --- |
| Real Stripe hosted £1.99 test Checkout, GB billing and guarded capture | Passed; signed payment event grants ownership |
| Equip and reload against actual hosted services | Passed |
| Already-owned repeat checkout | Server HTTP 409 |
| Other disposable account | No payment or frame leaked |
| Full provider test refund | Ledger refunded; frame removed despite saved preference |
| Replay success after refund | One event row; no restored frame |
| Original six payments / thirteen events | Preserved exactly |
| Local real-handler browser suite | Seven scenarios, including forged return/preference, cancellation, two-browser restoration, offline/reconnect, refund, sign-out and reflow |
| Existing support browser regression | Nine checks passed; repeated same-account auth notifications preserve declarations |
| Solitaire permanent design suite | Eight checks passed; new captures in this milestone's solitaire folder |
| Production build | Pilot hidden and checkout disabled, including forged query |
| Unit tests and lint | 331 tests passed; lint clean |
| Build, SEO and all-eight-game browser suite | Passed, including saves, offline play and worker updates |

[Hosted purchase](evidence/profile-purchase-20261212/hosted-pay.json), [hosted refund](evidence/profile-purchase-20261212/hosted-refund.json), [replay/public guards](evidence/profile-purchase-20261212/final-hosted-checks.json), [local browser checks](evidence/profile-purchase-20261212/browser-checks.json), [production guards](evidence/profile-purchase-20261212/production-build-checks.json).

![Actual hosted test frame at phone width](evidence/profile-purchase-20261212/hosted-pay-phone.png)

The frame's partial-refund and open/won/lost dispute metadata routes have signed-handler regression coverage. This hosted run used a full refund, without creating another provider dispute. Independent-browser same-account equip/restoration used the loopback SDK fixture; actual hosted ownership/equip was verified through reload. Prior hosted support dispute evidence remains separate. A receipt was generated; no second receipt email was sent.

## Preview and live gate

Run `node --experimental-strip-types scripts/preview-hosted-payments.mjs`, then visit `http://localhost:5173/profile/`. The existing preview seeds only the allowlisted disposable test account and binds IPv6 loopback. Never deploy it publicly. The unrelated IPv4 app is preserved. The verification payment was fully refunded, so the frame is intentionally unavailable until another explicit test purchase.

Tooling: `prepare-profile-purchase.mjs`, `verify-profile-purchase.mjs`, `verify-hosted-profile-purchase.mjs`, `verify-profile-purchase-final.mjs`. Hosted tools enforce test-only identity and reuse the recorded session; `pay` refuses a completed session. Private tokens and Checkout URLs stay in ignored local state.

Before live sales: accept the actual appearance/product/price; publish purchase/refund/support information and resolve offer/tax treatment; separately authorise and implement live configuration, webhook/receipt settings and acceptance, including concurrent unfinished duplicate-checkout prevention/recovery. This pilot does not approve live sales. No paid infrastructure is required. Earlier owner/device gates remain open.
