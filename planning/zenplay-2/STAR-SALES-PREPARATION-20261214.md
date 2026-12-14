# Star sales: next hosted qualification

**Subsequent owner approval and completed rollout:** the owner explicitly approved
the named migration, six functions and £10 TEST purchase/refunds. [Completed hosted
qualification and final disabled state](STAR-COLLECTION-HOSTED-20261214.md). The
preparation below is retained as the original approved scope and frozen manifest;
do not rerun the completed provider purchase to refresh evidence.

14 December 2026. Local preparation complete; hosted operations in this scope
remain pending exact approval. Real-money checkout remains disabled.

## What this advances

The published policies and immutable account confirmations are already implemented
under the earlier approved rollout. The newer collection supports 1–25 stars in a
purchase at £2 each, with quantity-aware confirmations/refunds. That v2 schema and
matching functions are still local. A current read-only hosted check confirms v1
terms, 17 payments, 43 events, three confirmations, zero live payments and **zero
unfinished star orders**. Every global/star purchase control and live qualification
is OFF. No provider write or hosted mutation was performed here.

The local policy summary now explicitly says 1–25 stars, £2 each, £2–£50 total.
Its versioned v2 contract already describes those quantities and partial refunds.
This wording is prepared locally, not published by this work.

## Exact next approval scope

Use the existing Supabase project **lwdgvjyodnzmfcdrpsbl** and existing Stripe TEST
account/£2 unit Price. No new infrastructure or paid service is required.

1. Refresh and verify the existing encrypted PC/E: backup, then apply only
   `20261214110000_profile_star_collection.sql`, SHA-256
   `5dcfdd385c1db48ba29a43b1c2145e6653fa81630caadc845150b6ba84d6db5e`.
   The prepared transaction locks the financial/control tables, preserves existing
   payment fields, events, accepted contracts, frozen confirmations, account/profile
   rows, unrelated offers and global controls, and registers just this migration.
   The new generated unit-price column is the only excluded historical payment
   field. Only the specified v2 star terms/catalogue fields change; sales stay OFF.
2. Deploy the frozen six-function snapshot: `create-support-checkout`,
   `read-commerce`, `stripe-support-webhook`, `create-profile-checkout`,
   `read-profile-commerce`, `stripe-profile-live-webhook`, with their frozen shared
   dependencies. Snapshot SHA-256:
   `62c6926103e4582819ce33f62d0dfc77e1cd5130a887fce03e06b44f434239e9`.
3. Temporarily enable only the existing allowlisted TEST star flow. Exercise one
   new five-star **£10 simulated Stripe payment**, concurrent request resumption,
   exact quantity/price/contract, at-payment confirmation/hash/Save, independent
   restoration, and other-account/live-mode denial. A £2 TEST refund must remove
   one unit; refund the remaining £8 and confirm zero units from this order.
   Keep any signed success replay harmless. Do not rerun the previously accepted
   single-star, dispute or Garden purchase lifecycles.
4. Close the test switches even if qualification fails. Preserve all old financial
   facts and the new test order/events/confirmation. Record read-only provider
   reconciliation, disabled live reads/checkout and a post-change backup.

No live Product/Price activation, live webhook enablement, live offer qualification,
readiness flag, real charge, customer email, public UI/policy publication, commit
or push belongs to this approval. The live function is updated for compatibility;
the Stripe live webhook subscription remains disabled. Do not enable paid sales
by treating successful test qualification as activation permission.

The [collection handoff](PROFILE-STARS-COLLECTION-20261214.md) explicitly requires:
“Before hosted rollout, obtain exact named approval for the new migration and
matching checkout, read and financial-webhook functions”. The general instruction
to work towards sales authorises this preparation; that named hosted step is now
concrete and ready for approval.

## Prepared artifacts and validation

[Rollout candidate](evidence/star-sales-preparation-20261214/rollout-candidate.json)
records every frozen file hash and the local snapshot path. `apply-collection.sql`
inside that snapshot is the guarded transaction, not an executed hosted migration.
Verify those exact hashes before executing; stop if the target/schema has changed.
Do not use a broad `db push` or regenerate a candidate silently after approval.

The local PostgreSQL runner exercised the same transaction, including deliberately
changing a historical payment: the guard rejected it and rolled back both DDL and
migration registration. The correct transaction then passed with legacy orders and
confirmations preserved. Seven database groups cover quantity limits, eight-way
reservation concurrency, fractional/cumulative refunds, refund-before-success,
dispute recovery, account/mode isolation and disabled-sales event processing.

384 application/function tests passed, production build and SEO/precache checks
passed, and changed-file lint passed. Sixteen collection browser groups and four
policy/confirmation browser groups passed; actual profile and policy phone renders
were inspected. Save produced the frozen confirmation byte for byte. All eight
permanent Solitaire design checks passed with additional game captures disabled.
Evidence is new in `evidence/star-sales-preparation-20261214/`; historical evidence
is preserved. Existing unrelated UI/settings work in the shared checkout is outside
the frozen hosted candidate and has not been published by this task.

Reproduce local preparation in PowerShell:

```powershell
$env:ZENPLAY_STAR_DB_EVIDENCE='planning/zenplay-2/evidence/star-sales-preparation-20261214/'
node scripts/verify-star-collection-db.mjs
node scripts/prepare-star-collection-rollout.mjs
```

`--hosted-preflight` adds existing hosted control/count reads only. The preparation
script never applies SQL, deploys functions, changes secrets or creates a payment.

## After hosted qualification

Prepare the matching v2 customer Profile and policy release over the **then-current
deployed source**, preserving the already-live account sync, indexing and analytics
settings. Do not deploy this entire dirty checkout. Obtain acceptance of that
concrete candidate and physical-phone experience; record actual player feedback
without presenting the prepared five-player kit as completed research. G11/G12
and explicit real-payment activation remain separate owner decisions. Retain the
already accepted recovery/provider evidence instead of repeating old purchases.

Rollback: close new TEST sales first. Preserve migration/contracts/confirmations
and process refunds/events; never delete financial history to undo the release.
Old v1 reservation calls deliberately fail closed under v2. Restore only a reviewed
compatible function snapshot, or leave new purchases unavailable while correcting
the issue. No real-money sales exist in this stage.
