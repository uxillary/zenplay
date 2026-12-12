# Payment privacy addition — ready for live-policy review

Owner decisions recorded 12 December 2026. Publish with the final purchase/refund pages before live sale; the currently published free-release notice remains unchanged. Initial purchases: Meadow profile frame, GBP 2 total once, UK residents aged 18+. No analytics, paid infrastructure or cloud-save sync added.

## Suggested payment section

If you buy a profile cosmetic, we use your account identifier, the offer and price, order/provider references, payment/refund/dispute status and relevant timestamps to deliver and restore it to your account. Your device stores which frame you selected, separately from proof of ownership. That selection cannot transfer a purchase. Online verification is required; your standard appearance is shown offline or when ownership cannot be verified.

Stripe hosts Checkout and receives the billing, payment and contact information you provide there. ZenPlay does not receive full card details or security codes. Our server checks the billing country before capture. It records the version of the terms you accepted, your immediate-delivery request and the adult/payment-authority and UK-residence declarations, without collecting a birthday or ID document. Those declarations are not independent identity, age or residence verification.

We use necessary purchase/account information to perform the purchase contract, keep required financial records to meet legal obligations, and retain proportionate fraud/dispute/support information for legitimate interests in protecting customers and operating the service. We do not sell that information or use payment activity for advertising. Optional support and bought cosmetics are separate from free games and earned rewards.

A refund or open/lost dispute suspends the affected cosmetic; it does not remove free play or earned content. Account deletion does not itself issue a refund or erase required accounting records. Payment links queued for review can be retained where delivery, disputes or another documented purpose still requires them; financial records and unnecessary account links follow separate retention criteria.

Necessary real accounting/payment/refund records are normally retained for five years after the relevant 31 January filing deadline, with statutory exceptions and documented holds. Ordinary support correspondence is normally deleted or anonymised 12 months after closure; necessary financial/legal extracts are retained separately. Failed/abandoned checkout records are reviewed for deletion after 90 days. Fictitious payment tests are reviewed after 30 days and do not automatically receive real accounting retention. Routine application logs have a 30-day maximum. Encrypted PC/external-drive recovery copies rotate seven snapshots with a 30-day maximum; later deletions are reapplied before restored data becomes accessible.

Cloudflare hosts/protects the site and routes support mail to Proton. Supabase hosts accounts, the private financial ledger and server functions; its configured database region is London. Stripe processes payments and keeps its own records under its applicable purposes and obligations. Providers/subprocessors may process information outside the UK; a London database does not imply UK-only processing. Refer to the existing provider safeguards section and add Stripe's current [privacy policy](https://stripe.com/privacy) and [data-processing terms](https://stripe.com/legal/dpa). Do not promise that deleting ZenPlay information erases all independently retained Stripe records.

For privacy, payment or refund help contact Adam Johnston trading as Uxillary at support@adamj.link, 14 Haughgate Terrace, Leven, KY8 4RZ, Scotland, United Kingdom, or +44 7850 478575. The rights, ICO complaint route and safeguards in the free notice continue to apply.

## Confirmation and operator procedure

The test purchase UI supplies a saveable contract and verified-status order record. Before live activation, use a separately versioned live contract and confirm the complete customer contract promptly in a durable form; a Stripe receipt alone must not be assumed to include the product compatibility/refund/privacy terms. A manual email with the full accepted terms attached is a possible initial workflow using the existing mailbox, subject to confirming it can send from the published support address and operating it promptly. No email has been sent and no paid delivery service added.

Each day during initial selling, review provider/ledger differences, failed webhooks and refund/support cases. Resolve discrepancies against provider facts before any corrective ledger action. The read-only `scripts/review-profile-payments.mjs` currently enforces the test identity and disposable users; a live operator workflow needs separate implementation/authorisation. No automatic refund, entitlement grant or record deletion is performed by that check.
