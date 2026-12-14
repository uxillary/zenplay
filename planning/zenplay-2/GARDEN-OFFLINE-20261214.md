# English Garden: offline ownership and purchase page

**Hosted follow-up completed:** the owner accepted this page direction and authorised the prepared hosted offline verification. The TEST reader/signing setup and one fully refunded new test purchase are now verified. See the [14 December hosted delivery and precise remaining phone/offline limits](GARDEN-HOSTED-OFFLINE-20261214.md). The local-stage account below is retained as historical evidence.

14 December 2026. Local implementation ready for owner review. **£4 once** remains the selected price. This stage makes the collection usable after an offline page restart and presents its three pieces on a visual purchase page. No hosted function, migration, Stripe object, real charge or public frontend was changed by this stage.

## Review

From the repository in PowerShell:

```powershell
node --experimental-strip-types scripts/preview-garden-offline.mjs
```

Open <http://127.0.0.1:5192/dev/english-garden-purchase/>. Use an `@example.test` address and code `123456`. This is a loopback simulation: the account, payment ledger and signing keys exist only while its server runs. Preview the table without buying, or complete one simulated £4 checkout and equip the bundle. Reload once online to let the actual service worker take control, then disconnect and reopen the page. Restore purchases uses the same account; it does not create another payment.

The page shows the botanical back, green table and matching profile frame; one clear price; separate preview and ownership states; a secondary account panel; restore controls; and readable, saveable purchase/refund information. The existing Solitaire renderer and saved hand stay mounted. Classic Simplified faces, court geometry, settings, earned rewards and accessibility remain independent. The proposed full refund within 14 days remains review copy, not a newly published commercial policy.

![Desktop purchase page](evidence/garden-offline-20261214/storefront-desktop.png)

[Owned phone capture](evidence/garden-offline-20261214/owned-offline-phone.png).

## Offline behaviour

The dedicated authenticated `read-garden-ownership` function reads the existing verified-entitlements RPC and signs a minimal permission record. It accepts no account selector or client ownership claim. ECDSA P-256/SHA-256 verification binds the record to its account, English Garden product, TEST mode, issuer/version, payment reference, issue time and exact 30-day expiry. Only public verification keys reach the browser; the private key stays on the server. The browser uses [Web Crypto signature verification](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/verify).

The cached record survives reload and service-worker offline startup. A successful account check refreshes it. Sign-out or switching accounts clears the previous permission; clearing site data requires signing in and restoring again. A signed absence result removes refunded/disputed ownership. A retained local check watermark rejects an older positive record after that negative check. Storage failures, expiry, wrong accounts, unknown keys and invalid signatures cannot grant durable permission. Existing hosted previews without receipt configuration retain their online/session behaviour and explicitly do not promise durable offline access.

Offline use has limits: a disconnected browser cannot learn about refunds until reconnecting or expiry. Browser time and local watermarks are not trusted hardware. A full restored storage snapshot or modified client is outside the protection of the local replay check. The receipt permits local appearance only and cannot write ledger ownership or create a payment. It contains account/payment references and expiry, not email, billing details or card data.

## Verification

- Full unit suite: 370 passed, including receipt validation, expiry, tampering, account binding, negative-record replay, storage failures and handler authentication/body/origin checks.
- `npx tsc -b`, lint and the normal production build passed. Removed an unused constant export from the concurrently edited privacy component to satisfy its existing Fast Refresh lint rule; privacy content/behaviour was preserved.
- `test:solitaire-design`: eight permanent regression groups passed, including mobile composition, court framing, appearance independence and drag previews. Historical captures were retained; this scoped change did not need a fresh full card gallery.
- Actual Edge/private built app/production service worker: five browser groups passed. One simulated purchase equips all pieces; another browser restores after clearing all its site data; offline navigation away and reopening retains ownership and the exact hand; Hint works; reconnecting after a refund removes ownership; replaying the older positive record with the negative watermark retained does not regrant; sign-out clears permission. Reflow checked at 320/390/768/1440. Two new screenshots only.
- All-eight-game browser suite passed, including game controls, save/continue, responsive layouts and offline reload/play. One initial CDP navigation timeout was followed by a successful complete rerun.
- Production guards: both private Garden routes return 404 and Garden purchase UI/artwork/offer remain absent from normal browser assets. SEO build checks and six Solitaire artwork tests passed.

Evidence: [offline groups](evidence/garden-offline-20261214/checks.json), [design](evidence/garden-offline-20261214/solitaire/results.json), [all games](evidence/garden-offline-20261214/gameplay/checks.json), [production guards](evidence/garden-offline-20261214/production/production-guards.json). These are local automated checks, not physical-phone, installed-phone-PWA or owner visual acceptance. No hosted offline round trip was claimed.

Focused rerun:

```powershell
node --experimental-strip-types scripts/verify-garden-offline.mjs
```

## Prepared next hosted test

The [previous £4 hosted test](ENGLISH-GARDEN-HOSTED-20261212.md) remains complete; its price and completed migration/product/two-function scope are not reopened. A separate optional hosted offline check needs just the **new** `read-garden-ownership` function and two signing secrets: `ZENPLAY_GARDEN_RECEIPT_KEY_ID` and `ZENPLAY_GARDEN_RECEIPT_PRIVATE_JWK`. No new database migration or Stripe product/Price is needed. The endpoint uses the existing TEST-account allowlist and TEST mode.

`scripts/prepare-garden-offline.mjs prepare-local` has prepared a candidate under the existing ignored private cache. [Public verification keys](evidence/garden-offline-20261214/public-keys.json) and a [non-secret preparation report](evidence/garden-offline-20261214/setup-prepare-local.json) are reviewable. No signing secret value is printed or committed. `apply-approved` is prepared but **was not run**; it sets only those secrets and deploys only that function. It must not be run as part of an unrelated stars/payment deployment. After the named hosted scope is approved and applied, `scripts/preview-hosted-garden.mjs --offline` uses the public key ring; its default invocation keeps compatibility with the existing hosted setup.

Next: owner reviews the collection/page, then qualify the prepared hosted offline reader and perform the phone trial. Final artwork/commercial qualification, live Garden activation and public publishing remain separate gates. No commit/push/merge/deployment is included here.
