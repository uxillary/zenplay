# English Garden: hosted offline verification

14 December 2026. The owner accepted the local purchase-page direction and explicitly requested hosted offline verification. **Completed:** the TEST-only signing reader is deployed, actual hosted ownership survives an offline page reopening, and one new £4 TEST checkout has been fully refunded. No public frontend, live sales, migrations or paid services were activated by this stage.

## Deployed scope

Only `read-garden-ownership` and its two prepared signing secrets were configured. The final reader is ACTIVE, version 3, with gateway JWT verification enabled and its own authenticated TEST-account allowlist. The P-256 candidate key was reused; it was not rotated or printed. The browser receives only its public verification key. [Deployment metadata and source hashes](evidence/garden-hosted-offline-20261214/deployment-verified.json).

Both existing port-5173 previews were already running, so the isolated built verification frontend used `127.0.0.1:5194`. That one additional explicit loopback origin was added to this TEST-only reader. No existing checkout/webhook function was redeployed or shared preview stopped. The verification creates Checkout through the existing authenticated SDK, then uses actual Stripe-hosted TEST Checkout with a synthetic test card and GB billing. This port is a private verification harness, not a newly published purchase destination.

The previous 12 December £4 pilot remains refunded and was not reused or charged again. A separate resumable offline-qualification record tracks exactly one new Garden payment. Its GBP 4 capture succeeded and its full provider TEST refund succeeded. No real money was taken.

## Verified

Seven recorded groups passed:

- The hosted endpoint rejects anonymous calls and caller-supplied account selectors. Its signed TEST records verify with the expected public key; the other test account receives no Garden ownership.
- One actual £4 TEST capture grants a 30-day, account/payment-bound signed record. Wrong-account verification and verification at expiry reject it. The exact hand, settings and earned progression remain unchanged.
- An independent browser restores the hosted purchase after clearing all site data and signing in again. It chooses equipment independently, without another payment.
- The actual private built app and production service worker reopen the page offline after navigating away. Hosted signed ownership and the exact hand survive; Hint works.
- A full TEST refund removes ownership on the next successful check. The disconnected browser retains its bounded permission until reconnecting, then removes it. Replacing the cached negative record with the older signed positive record cannot regrant after an offline page restart while the newer local watermark is retained.
- Genuine signed provider success-event replay does not regrant the refunded bundle. Sign-out clears the receipt and remembered account from that browser.
- Exactly one new Garden payment remains in the ledger as refunded. All 13 historical payments' financial fields and all 24 original event rows match; the original Garden pilot remains intact. Live payment rows are zero and checkout/policy/delivery controls remain false.

[Machine-readable verification](evidence/garden-hosted-offline-20261214/hosted-verification.json).

![Actual hosted ownership, offline phone table](evidence/garden-hosted-offline-20261214/hosted-offline-table-phone.png)

[Refunded phone state](evidence/garden-hosted-offline-20261214/hosted-refunded-phone.png). Two new captures, in a new folder; historical evidence is retained. The phone table capture was inspected and retains the approved Classic Simplified framing.

## Preservation qualification and checks

The initial finalisation compared against the older 12 December snapshot byte for byte. One historical failed `support_10_gbp` record differed only in `updated_at`: the baseline says 11 December 23:20, while the current timestamp is **12 December 23:18**, before this deployment. The financial fields and status match. This difference is explicitly recorded in the report, not silently ignored or written back. All other compared historical payment rows and the 24 original events match exactly. The finalisation was completed read-only using the already-refunded pilot; no replacement payment was created.

TypeScript build checking, focused lint, seven receipt/handler tests and the normal production build/Guard check pass. The normal build returns 404 for both Garden preview routes and excludes the purchase pilot from browser assets. The earlier full 370-test suite, permanent eight-group Solitaire design regression, all-eight-game browser checks, artwork and SEO evidence remain applicable: this stage changed no card geometry, shared styles or game engines. It added the hosted private-build gate and verification tooling only.

## Boundaries and next step

This confirms **offline page reopening in a real desktop browser using the production service worker**, not a full browser-process restart or a physical installed-phone trial. There is no immediate refund notification while disconnected. Offline expiry uses browser time, and the local replay watermark does not protect against restoring a complete old storage snapshot or modifying the client. The signed record cannot write payment ownership. These limits remain as described in the [local implementation](GARDEN-OFFLINE-20261214.md).

The next step is the physical phone/installed-PWA trial, followed by final product/artwork/commercial qualification and the separately approved live/public release. The selected £4 price and this completed hosted offline scope do not need another approval.

Do not rerun a purchase just to refresh evidence. The safe completion command rechecks the already-refunded payment and hosted signed absence:

```powershell
node --experimental-strip-types scripts/verify-hosted-garden-offline.mjs --finish
```

Live sales, public publication and commit/push/merge remain outside this stage.
