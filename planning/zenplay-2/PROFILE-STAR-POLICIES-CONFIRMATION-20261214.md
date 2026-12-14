# Profile-star policies and complete purchase confirmation

14 December 2026. **Approved hosted setup and public policy publication complete.**
The owner explicitly approved the single migration, two readers and policy pages
after reviewing the prepared changes. Live checkout remains disabled. No paid
service, real charge or customer email.

## Customer experience and owner decisions

The owner delegated the choice of confirmation flow. Use an automatic, immutable
confirmation in the purchaser's private account, with Save and Print. No manual
email queue or extra acknowledgement delays delivery. A separate Stripe receipt
does not replace the full contract. The complete accepted V1 terms remain unchanged.

- One optional decorative star, **£2 total**, one time. UK residents aged 18+
  authorised to pay; this payer restriction does not limit free games.
- Adam Johnston trading as Uxillary; 14 Haughgate Terrace, Leven, KY8 4RZ,
  Scotland, United Kingdom; support@adamj.link; +44 7850 478575;
  https://adamj.link. Card statement may show ADMJSKI.
- Full no-reason refund within **14 calendar days**, immediate supply without
  a cancellation-right waiver. No fee deduction. Other statutory rights remain.
- Acknowledge within two working days; decide within five after enough information;
  submit approved refund within five. Legal deadlines take priority.
- The original accepted contract, all evolution thresholds and cumulative prices,
  service/online compatibility limits, refund/dispute effects and model cancellation
  instructions are readable and saveable before purchase.

The dedicated `/profile-stars/terms/` policy uses the versioned contract as its
source. Privacy explains payment fields, lawful bases, Stripe/provider transfers,
account deletion, financial/active-restoration retention and the existing free
PC/E: encrypted backups. Necessary accounting retention is normally **at least**
five years after the relevant 31 January filing deadline; minimal restoration
facts can remain while an active purchase and supported service continue. Routine
support is normally 12 months after closure. Restricted tests use the shorter
review schedule. Downloaded copies are controlled by their owner.

## Confirmation and timing

`20261214100000_profile_star_confirmations.sql` creates a service-only confirmation
table and an immutable-update guard. A verified successful star payment freezes
the complete accepted contract and order facts inside the same database transaction
that records its paid state. Star counts require that confirmation. Failure rolls
back the event/projection and grants no star; the existing webhook can retry.
This does not reverse a provider capture, so existing retry/uncertain-order support
procedures still apply.

The text contains order/payment references, UTC creation/payment/issue times,
product, quantity, unit/total price, zero delivery charge, seller and contact details,
terms version/hash, immediate-delivery request, retained rights and complete terms.
It is addressed to the purchaser of that private order without adding their email,
billing address or account identifier to the confirmation store. SHA-256 checks
the frozen text. Refunds/disputes change current ownership/status, never this copy.

Existing three refunded/part-refunded TEST orders receive clearly labelled
**historical replacement copies** issued now. These do not claim original delivery
timing. The migration preserves all original payments, events, users, offers,
accepted contracts and controls. Retention unlinking removes account access;
guarded payment deletion cascades to its confirmation. Provider review still blocks
premature cleanup.

The existing readers gain authenticated account-and-mode-scoped access, plus exact
older-order-reference lookup. Default history is capped at 100; exact lookup is
available for older retained orders. Responses are `no-store`. Other accounts and
the opposite provider mode receive 404. The private UI clears confirmation state
on account changes. Save reproduces the frozen text byte for byte; print escapes
all text as inert HTML. Customers can save their copy before deleting the account.

Business Companion defines a durable medium to include a personal account area
when personally addressed information can be stored/accessed for future reference
and reproduced unchanged. GOV.UK requires full saveable confirmation and the
appropriate delivery timing. This design implements those properties; owner
acceptance of the actual hosted/customer release is still required.

- [Trading Standards distance-sales guidance](https://www.businesscompanion.info/en/quick-guides/distance-sales/consumer-contracts-distance-sales)
- [GOV.UK online selling and confirmation](https://www.gov.uk/online-and-distance-selling-for-businesses/online-selling)
- [Consumer Contracts Regulations, regulation 16](https://www.legislation.gov.uk/uksi/2013/3134/regulation/16)
- [Stripe privacy](https://stripe.com/privacy), [UK DPA](https://stripe.com/gb/legal/dpa)
  and [transfer terms](https://stripe.com/legal/dta)

## Verification and prepared rollout

[Evidence](evidence/star-confirmation-20261214/):

- Seven disposable PostgreSQL scenario groups passed: preserved financial facts;
  honest historical copies; atomic confirmation and delivery; rollback/retry;
  refund/replay/immutability; roles/account/mode isolation; actual guarded retention
  cleanup and cascading copies. Synthetic live controls were used only inside the
  destroyed loopback cluster, never on the hosted project.
- Four real isolated Edge scenarios passed with two inspected 390px captures:
  complete policy; automatic confirmation and actual download; refund/older lookup;
  sign-out/account isolation. No provider connection or charge in this fixture.
- 375 application/function tests passed. Changed TypeScript/TSX lint passed.
  Production build and SEO/precache checks passed, with 21 public sitemap URLs
  retained and the new policy route noindex. Eight permanent Solitaire design
  regressions passed with no new game/artwork/CSS edits.
- Hosted **read-only** preflight: 17 payments, 43 events, three paid-history TEST
  star orders, zero live payments. Global checkout/policies/delivery flags OFF,
  both star checkout flags OFF, live star offer unqualified.
- `reader-candidate.json` freezes only `read-commerce`, `read-profile-commerce`
  and shared dependencies. No checkout/webhook deployment or secret change is needed.
- `policy-candidate.json` stages only privacy, policy, route wiring and required
  pure dependencies over the actual current Git-deployed production commit
  `9dbc97df9520e5871308c2dafec8131859833194`, deployment
  `26f1322a-25c2-4ef1-b490-04a3c9b14d97`. The older recovery snapshot is not used
  to overwrite the newer public release. Public browser payment flags stay unset;
  indexing and analytics-off settings are preserved. No unrelated local sync,
  Garden, game, book or broader profile UI changes enter this candidate.

New migration SHA-256:
`182bd69c682be5835d933a3e4b26d2fc2d094ffa060ea3c435dd05811cbb23b6`.
The operator is read-only unless called with `--apply-approved=<exact hash>` and
requires a fresh verified existing encrypted PC/E: backup. It fingerprints all
existing financial/account/catalogue/contracts/control records in the application
transaction. It registers only this one migration; never `db push`.

## Approved rollout and remaining gates

The existing production-migration exceptions named other files. The owner supplied
the new specific approval: “Approve the confirmation migration, two readers and
policy-page publication.” That approval is complete; it does not enable live sales
or close the broader G11/G12 owner acceptance gates.

Completed:

- Fresh encrypted PC/E: backup before the single migration; both copies verified.
- Applied only the named confirmation migration, preserving all seven original
  financial/account/catalogue/contracts/control fingerprints. Payment/event counts
  remained 17/43, with zero live payments and every control unchanged/OFF.
- Deployed the frozen two-reader snapshot only. Hosted verification passed for all
  three historical TEST confirmations: exact hashes/accepted terms, exact-reference
  retrieval, other-account and live-mode 404s, direct-table denial, zero live stars
  and unchanged payment/event totals. No new provider session, payment or event.
- Published only the isolated policy/privacy candidate as
  `98d1dd5c-124b-47f7-be44-ba1b37f453d2`. [Payment policy](https://playadfree.games/profile-stars/terms/)
  and [privacy](https://playadfree.games/privacy/) match their build hashes exactly.
  Their contact information retains `no-transform` protection. Home/support match
  the candidate after excluding the CDN's existing inert discovery metadata;
  no analytics beacon or payment-mode setting was introduced.
- Actual public phone-width Edge verified deep-link hydration, readable layout,
  exact complete-terms download and privacy/policy navigation. One additional
  published capture was inspected. The 21 public sitemap URLs/indexing remain;
  policy/privacy and Pages aliases remain noindex.
- Runtime disabled acceptance passed: both disposable accounts receive explicit
  live-checkout-disabled HTTP 503, live ownership remains empty, invalid signed
  webhook input is rejected, and public support remains payment-disabled.
- Captured the exact deployed source delta for the existing encrypted backup in
  `scripts/backup/recovery/deployed-policy-release-20261214.json`, preserving the
  older recovery snapshot. A post-change PC/E: backup is recorded separately.

See `migration-applied.json`, `readers-deployed.json`, `hosted-confirmations.json`,
`policy-published.json`, `public-verification.json`, `disabled-acceptance/hosted.json`
and the before/after backup reports in the evidence folder. New at-payment timing
and rollback/retry were exercised with the exact SQL in disposable PostgreSQL;
hosted confirmation reads used the three existing real-provider TEST orders,
honestly marked historical. The already accepted provider lifecycle was not repeated.

Do not mark `policies_ready` or `contract_delivery_ready` true until the actual
hosted/published experience is accepted. Those flags remain false in this work.
Public star-purchase UI and owner phone acceptance remain separate release work;
the policy-only candidate does not publish the broader local Profile changes.
Live activation always requires separate explicit instruction: product/Price
activation, offer qualification, webhook enablement and coordinated gates are
excluded. No additional seller or support details are currently required.

Recovery: keep checkout OFF. Preserve issued confirmations and financial facts;
diagnose/retry a failed webhook rather than deleting an order. Reader functions
can be reverted to the previously deployed source if needed; policy deployment
can roll back to the recorded previous deployment. Never drop the new table after
issuing confirmations merely to roll back the UI. Existing backup/restore and
financial event evidence remain intact.
