# English Garden — hosted test preparation

**Superseded approval/price status:** the owner subsequently selected **£4 once**
and approved proceeding. The price-corrected migration and hosted test setup are
now complete; see the [actual delivery and evidence](ENGLISH-GARDEN-HOSTED-20261212.md).
The £6.99 amount and migration hash below are historical preparation, not current
instructions to apply. No further approval is needed for the already completed
scoped test changes.

12 December 2026. The owner's “next stage please” advances qualification of the
bundle for a real hosted **test** purchase. Preparation and read-only inspection
are complete. No hosted migration/configuration, provider product, charge or
frontend publication has been performed for English Garden.

## Concrete change for hosted approval

| Action | Exact scope |
| --- | --- |
| Fresh backup | Reuse the existing encrypted PC/HDD backup; no new service/storage |
| One migration | `20261212130000_english_garden_test_bundle.sql` only |
| Test catalogue | One qualified test offer, `collection_english_garden_gbp`, GBP 699 minor units, product `collection-english-garden` |
| Reservation | New service-only `reserve_test_collection_checkout(uuid,text)`; Meadow's function stays intact |
| Stripe test objects | One English Garden TEST product and one one-time GBP 6.99 TEST Price, idempotently reused on retries |
| Server configuration | New test Price secret plus `ZENPLAY_GARDEN_TEST_ENABLED`; existing test mode and disposable-account allowlist remain required |
| Two function updates | `create-support-checkout` and `stripe-support-webhook`; no live-function or public frontend deployment |
| Acceptance | Existing disposable accounts: real Stripe test checkout, duplicate/resumed checkout, verified equipment/restoration, account isolation, full test refund and late-event/replay checks |

The migration SHA-256 tested locally is:

```text
665177676b772ddf95cdfb0a72d79a9942242015619648f949f6ce80212c5810
```

The inserted rights/owner notes explicitly qualify controlled **test evaluation**
on owner-approved application. They do not assert commercial artwork clearance
or final live pricing. Where the separate live infrastructure is installed, the
new row inherits `live_qualified=false`. No live switch is changed.

The current [roadmap's G11](roadmap.md#zp11--ethical-monetisation) requires
“Separate explicit approval” for “premium pilot qualification”. The
[bundle qualification plan](ENGLISH-GARDEN-BUNDLE-20261212.md#next-qualification-step)
requires the exact database change to be prepared/reviewed before hosted approval.
This affects the shared production-labelled database even though all new financial
records are test-only. Earlier Meadow/live-disabled approvals cover their named
changes, not this new migration. Stop before applying this scope until approved.

## Verified now

- Ten local PostgreSQL groups pass, using eight concurrent connections and a
  disposable loopback cluster that was stopped and removed. One reservation is
  created; failed attempts retain their session; account/product boundaries and
  browser-role denial pass. Paid webhook races block duplicate ownership. Partial
  refunds/disputes suspend access and require review. Full refunds survive late
  success/replay. Existing Meadow rows and disabled live controls stay exact.
- The full application/function suite passed **352 tests**; the subsequent focused
  hosted-Garden activation tests pass all four cases. Full/focused lint and the
  TypeScript production build pass. The server needs both explicit test mode and
  the exact activation flag; ordinary/default handlers reject the product.
- The local bundle browser suite passes all six groups with two fresh captures
  under this milestone. All eight permanent Solitaire design groups pass.
- Production exclusion and SEO/worker checks pass: both development URLs return
  404 and the Garden pilot stays out of production browser assets. The current
  build precaches 369 entries, including separately developed profile-star work.
  No unrelated work was reverted or deployed.

Actual phone gameplay was visually inspected; the bundle does not change approved
card faces/geometry. The local preview is still a simulator. No hosted Garden
purchase, refund, email or two-device acceptance is claimed yet.

## Read-only hosted preflight

The verified test Stripe identity has **no** Garden product/price. Supabase has
no Garden offer, payment or reservation function. The existing ledger contains
**12 payments and 24 events**, all test-mode, and live checkout is off. Before/after
preflight counts match. The existing encrypted backup last reported success at
05:48 UTC with a verified E: copy; a fresh backup is required before application.

The initial automatic approval review rejected the database preflight because
the scope of `db dump --dry-run` was unclear. Installed CLI help and the
[official CLI reference](https://supabase.com/docs/reference/cli/supabase-db-dump)
confirm that this flag prints the command script rather than running a dump.
The same preflight was then approved and completed: it parses connection settings
in memory, never executes that script, and runs only SELECT counts/booleans with
`default_transaction_read_only=on`. No database dump, private rows or credentials
were exported into evidence. This read-only check is no longer blocked.

[Database checks](evidence/english-garden-hosted-prep-20261212/reservation-db.json) ·
[Hosted database preflight](evidence/english-garden-hosted-prep-20261212/migration-preflight.json) ·
[Provider preflight](evidence/english-garden-hosted-prep-20261212/provider-preflight.json) ·
[Local browser checks](evidence/english-garden-hosted-prep-20261212/browser/checks.json) ·
[Current phone capture](evidence/english-garden-hosted-prep-20261212/browser/bundle-game-phone.png) ·
[Production guards](evidence/english-garden-hosted-prep-20261212/browser/production-guards.json).

## Prepared runbook — after approval

1. Run the existing `scripts/backup/free-backup.mjs`; require a complete encrypted
   PC/HDD copy. The migration operator refuses a backup older than 15 minutes.
2. Run `node scripts/garden-test-migration.mjs` for the read-only preflight.
   Apply only the reviewed hash:

   ```powershell
   node scripts/garden-test-migration.mjs --apply-approved=665177676b772ddf95cdfb0a72d79a9942242015619648f949f6ce80212c5810
   ```

   The operator requires the exact local DB proof and verifies existing financial,
   event, Auth-user and other offer fingerprints in the same transaction. It
   registers only this migration. It does not execute `db push` or another pending
   migration. Applying again does not insert a second offer.
3. Run `node --experimental-strip-types scripts/prepare-garden-hosted-test.mjs --apply-approved`.
   It checks the test-only Stripe identity and qualified row; creates/reuses only
   the named test objects; explicitly disables the Garden flag while deploying
   the two compatible test functions, then enables only that test flag. A partial
   deployment leaves the new product disabled. Existing test/live credentials,
   webhook endpoint, account allowlist and public frontend are not replaced.
4. Run `node scripts/preview-hosted-garden.mjs` on IPv6 loopback port 5173. It
   reuses the existing disposable account and public browser key; no service key
   is sent to the browser. It does not itself initiate Checkout. Open the printed
   URL, confirm the test declarations and complete Stripe test Checkout.
5. Use `scripts/verify-hosted-garden-ledger.mjs verify-paid` for provider/ledger
   association, GB capture, ownership and account isolation. Check actual equipment
   and an independent browser; compare the saved hand/settings/earned equipment.
   Run its explicit `refund-approved` action for the full test refund, wait for
   the signed webhook, then run `verify-refunded`. Verify signed replay through
   the existing isolated provider-event workflow and confirm no regrant.
6. Record actual evidence separately. On failure, disable
   `ZENPLAY_GARDEN_TEST_ENABLED`; retain financial rows/events and test provider
   associations. Do not delete paid/refunded records or roll back other migrations.

The `prepare` and migration tools inspect by default. No `--apply-approved` action
has been executed in this stage. The hosted ledger verifier is prepared and linted,
but has not been run against a Garden purchase because none exists yet.

Durable purchased offline caching, final commercial artwork/value, published
purchase information and explicit live release remain separate work. No paid
infrastructure, live charge, public offer, commit/push/merge or ZP12 is included.
