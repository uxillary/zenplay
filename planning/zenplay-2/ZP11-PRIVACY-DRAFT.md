# ZenPlay privacy and payment-retention notice — draft

**Superseded for the first free release:** the owner requested a finished free-release page on 12 December 2026. The [completed free notice and delivery record](ZP11-PRIVACY-FREE-RELEASE.md) describe the actual `/privacy/` implementation. Keep this longer draft for separately approved future commerce; its worksheet questions are not published on the free page.

Updated 12 December 2026. **Owner-review draft, not published or effective. Live checkout remains disabled.** The approved retention schedule, support targets, refund minimum, Proton destination and initial 18+/UK payment scope are adopted here. Analytics removal and guarded database retention are implemented. Mailbox enforcement, provider/recovery arrangements and remaining publication checks still need completion. See [current decision status](ZP11-OWNER.md#policy-draft-decisions) and [retention operations](ZP11-RETENTION.md).

## Who is responsible

ZenPlay is operated by **Adam Johnston trading as Uxillary**, United Kingdom. Adam Johnston is responsible for the personal information described here.

For privacy, account, payment or refund enquiries, email **[support@adamj.link](mailto:support@adamj.link)**. You can also contact us at **14 Haughgate Terrace, Leven, KY8 4RZ, Scotland, United Kingdom**, or **+44 7850 478575**. Our business website is **[adamj.link](https://adamj.link/)**.

Effective date: **[D6 — set only when the final notice and matching service configuration are approved]**.

## Playing without an account

You can play ZenPlay's core games without an account or payment. Saves, statistics, Daily Table progress, achievements, earned accessories, favourites and preferences are kept in your browser's storage. The installed/offline version also keeps public game files so it can work without a connection.

Local records remain on that browser/device until you remove them or the browser clears them. Clearing site data can remove saves, local profiles and offline files. Signing out or deleting an online account does not, by itself, erase local gameplay. A player-data export is a copy you control; keep it somewhere private.

Our hosting provider still receives information needed to serve requests, even when you play as a guest. “No account required” does not mean that hosting or security services receive no technical information.

## Optional accounts and local progress

If you choose an account, we use your email address to send sign-in codes and maintain your authenticated session. Supabase maintains an account identifier, authentication records and related timestamps. If you connect a private profile, we store its display name, selected favourite game and profile timestamps. These profile details are not a public player directory.

Browser storage keeps your session so you can stay signed in. Use Sign out on a shared device. Never send us a sign-in code, password or session token.

**Cloud-save sync is not available in the first release.** Your games and playing record stay on this browser/device, even if an optional account is configured. An account does not back up local progress. Use Export progress to keep a copy before clearing browser data or changing devices. Local earned progress is never proof of a commercial purchase.

**Publication note:** the owner explicitly deferred cloud-save sync on 12 December 2026. Public builds now suppress sync controls, account observation and continuity transport; the separate continuity database migration has not been applied. The explicit development fixture remains for future work. Account/privacy wording must still match the final release's actual account configuration. A future cloud-save release needs its own notice update and hosted verification.

## Payments and receipts

**Current status: live payments are unavailable.** Restricted test checkout uses Stripe test mode and simulated cards. Test transactions do not move real money. Test participants may provide a real receipt/support email; that contact information is still personal information.

When separately approved live payments open, they will initially be available only to people **aged 18 or over who reside in the United Kingdom**. This limits payments, not free play. The restricted test flow requires adult/payment-authority and UK-residence declarations, and a GB billing address before capture. These declarations and the billing check do not independently verify age or residence. The separate live release must preserve and validate those controls; 18+ is the initial business policy, not a gambling requirement.

If live payments are separately approved, Stripe will host checkout and collect the payment, billing/contact and security information it needs. ZenPlay does not receive your full card number or card security code. Authorised account operators may see limited payment and billing details in Stripe's Dashboard for support, refunds and disputes.

Our ZenPlay payment records contain your account reference, chosen support offer, amount/currency, provider checkout/payment/event references, status and relevant dates. Stripe metadata also records the payment-eligibility declaration flags, UK country, policy version and declaration time. We do not ask for a birthday or identity document. Stripe collects the billing address; the ZenPlay ledger does not copy the full address. Verified event facts let us recognise payment success, failure, expiry, refunds and disputes without treating a checkout return page as proof of payment. The application ledger does not retain raw webhook payloads or full billing/card details.

Stripe keeps its own payment, receipt, fraud-prevention and compliance records. Its responsibilities vary by activity; it is not solely our processor for every purpose. Read [Stripe's privacy policy](https://stripe.com/privacy). A receipt may display **Uxillary**, and the existing card-statement descriptor is **ADMJSKI**.

No purchased cosmetic is currently offered. If one is introduced later, its separate terms will explain ownership, restoration and refund effects before purchase.

## Why we use information

The following basis mapping is proposed for owner confirmation under **D4**:

| Purpose | Proposed basis |
| --- | --- |
| Provide an account, connected profile or payment service where available | Perform the service contract or take requested steps before it |
| Keep accounting records required by applicable law | Legal obligation, limited to records that obligation requires |
| Protect accounts, verify payments, investigate misuse/disputes and maintain service reliability | Legitimate interests in a secure and reliable service, balanced against people's rights |
| Answer ordinary support questions and retain a proportionate case record | Contract where relevant; otherwise legitimate interests in resolving enquiries |
| Optional measurement or other processing requiring permission | The separately assessed basis and any required consent/controls; see D4 |

You can decline an account or payment and continue free play. We need the relevant email/account/payment information to provide those optional services. We do not use gameplay records for advertising or sell them. We do not ask for medical diagnoses; display/accessibility preferences are used to configure the experience, not to infer health conditions.

## Hosting, measurement and recipients

We use **Cloudflare** to deliver the website and **Supabase** for authentication, private database records and server functions. The current Supabase database is configured in London. That location does not guarantee that every provider operation, support service or subprocessor stays in the UK.

Cloudflare Web Analytics was disabled on 11 December 2026. Following an owner-approved rebuild, checks of the public homepage, Profile and Support pages and the browser found no Cloudflare analytics beacon. The repository’s optional measurement interface remains disconnected. Essential browser storage continues to support saves, preferences, sessions and offline play; Cloudflare hosting/security request processing continues separately from optional analytics. This change does not erase historical analytics already held by the provider.

Payment information is shared with **Stripe** and its payment partners as needed to process the payment and handle fraud, refunds and disputes. Support mail to **support@adamj.link** is forwarded through **Cloudflare Email Routing** to **Proton Mail**, as confirmed by the owner and public mail-routing records. This does not mean external email is end-to-end encrypted throughout its route. Authorised service operators and advisers may access information when needed for their work. Information may also be disclosed where legally required or necessary to establish or defend a legal claim.

**[D5 — complete before publication:]** Confirm the relevant provider agreements, locations/subprocessors and safeguards for any restricted international transfers, and explain how to obtain a copy of the applicable safeguards. Do not state that a transfer assessment or contract has been completed without evidence. Provider information: [Supabase privacy](https://supabase.com/privacy), [Cloudflare privacy](https://www.cloudflare.com/privacypolicy/), [Stripe privacy](https://stripe.com/privacy), [Proton privacy](https://proton.me/legal/privacy).

## How long information is kept

We aim to keep only what is needed for the stated purpose. The owner has approved the following D1 schedule. Guarded database cleanup is active; provider review, mailbox operation and recovery verification remain necessary to deliver the full schedule:

| Information | Approved policy period or criterion; implementation verification remains required |
| --- | --- |
| Local saves, preferences, offline files and downloaded exports | Until you remove them or your browser/device clears them; exports remain wherever you save them |
| Online account/private profile; synced progress only if that service is enabled | While you keep the account; delete the active account/profile through the verified account-deletion process. Resolve provider backup/log periods under D5 |
| Minimum records of real payments, refunds and financial disputes needed for sole-trader tax/accounting | Normally at least five years after the 31 January filing deadline for the relevant tax year, subject to applicable exceptions and a documented legal hold; confirm the schedule with the accounting adviser |
| Account links and extra payment-support information not needed for accounting | Keep only while needed for payment support, restoration, fraud/disputes or another documented purpose; review within 30 days after account deletion, with any necessary exception recorded |
| Ordinary support messages | Delete/anonymise 12 months after the case closes; retain only necessary extracts separately where a payment/legal record needs them |
| Failed/abandoned checkout records | Delete/anonymise 90 days after closure unless needed for an identified security/dispute case |
| Operational/security logs | Policy maximum 30 days for routine application logs; the current Supabase Free API/database log window is one day. Verify other providers and any justified incident retention under D5 |
| Disposable test users and verification data | Review/cleanup within 30 days after owner acceptance of testing; do not apply real-payment accounting retention to fictitious transactions automatically |
| Backups and independently held provider records | Supabase Free does not include provider project backups. Operator-controlled encrypted PC/HDD recovery copies keep seven latest verified snapshots with a 30-day maximum; disconnected media is processed on reconnection. Reapply later deletions/unlinks before restored data becomes accessible. Separate provider legal retention still needs verification |

Deleting an account removes its active authentication/private-profile records and queues associated payment links for review after 30 days. A guarded daily procedure can remove unnecessary account links or expired payment records only after a current provider-data review; holds, unresolved disputes and recent activity can prevent cleanup. A reference retained pending review can remain personal information even without an active login. Deletion does not issue a refund or transfer a payment to a new account. Financial retention must be limited to a documented purpose.

**Implementation/publication note:** the owner-approved database retention migration, webhook compatibility update and daily 03:17 UTC cleanup are deployed. No current payment records were eligible for deletion or unlinking. The two disposable test accounts are due for first review on 11 January 2027; Auth-user deletion remains a separate verified operator action. The job runs only while the project is active and cannot replace provider review. Proton case closure/12-month cleanup remains a scoped operator process, not a verified mailbox automation. Complete those supplier/recovery arrangements before promising timed erasure. Do not promise all Stripe records will be removed when a ZenPlay account is deleted. See the [retention runbook](ZP11-RETENTION.md).

## Your choices and rights

Contact support@adamj.link to ask about access, correction, deletion, restriction, objection or portability where the relevant right applies. We may need proportionate identity verification. Some records may need to remain for legal obligations or justified claims; we will explain any relevant limit. Where processing relies on consent, you may withdraw it without affecting earlier lawful processing.

We aim to handle data-rights requests within the applicable statutory period, normally one month, and explain any lawful extension. Ordinary support response targets do not replace that deadline. You can complain to the [Information Commissioner's Office](https://ico.org.uk/make-a-complaint/) without first completing our support process.

We do not use ZenPlay gameplay or payment records to make solely automated decisions with legal or similarly significant effects. Payments will be limited to adults aged 18 or over resident in the UK. That payment restriction does not establish an age restriction for free play or optional accounts. **[D6 — review children's-information obligations for the actual free/account service before publication; do not invent an age-verification or parental-consent system.]**

## Draft review notes and sources

Keep this file outside public output until its labels are resolved. Payment age/territory decisions are recorded; the live eligibility release, supplier/transfer arrangements, the broader free/account audience review and publication acceptance remain open. The test-only controls are implemented and verified; see [payment eligibility](ZP11-PAYMENT-ELIGIBILITY.md) and the [backup/recovery recommendation](ZP11-BACKUP-RECOVERY.md). Planned publication URL: `/privacy/`; set the effective date on approved publication. Analytics removal and database retention were separately authorised and implemented; this text does not authorise further production changes. Live checkout remains disabled.

References checked 11 December 2026: [ICO privacy-information checklist](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/the-right-to-be-informed/what-privacy-information-should-we-provide/), [ICO erasure/backup guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/individual-rights/right-to-erasure/), [HMRC sole-trader records](https://www.gov.uk/self-employed-records/how-long-to-keep-your-records), [Cloudflare measurement collection](https://developers.cloudflare.com/web-analytics/data-metrics/data-origin-and-collection/) and [Supabase backup documentation](https://supabase.com/docs/guides/platform/backups). ICO direct pages returned a maintenance notice during drafting; cached official guidance informed the checklist, and current wording should be rechecked before publication. Implementation evidence is in [ZP09](ZP09.md), [ZP10 release findings](ZP10-RELEASE.md), [payment verification](ZP11-TEST-SETUP.md) and the account/deletion/ledger source files.
