# Free-release privacy notice — completed 12 December 2026

**Subsequently deployed at the owner's request:** [live privacy notice](https://playadfree.games/privacy/) and [deployment/hosted verification](PRIVACY-DEPLOYMENT-20261212.md). Production deployment `2456f08f-4096-4dd7-b620-6faa09933be0` includes the page/links, disabled cloud-save scope and the privacy-path no-transform fix. The contact address is readable without JavaScript; public offline/update and checkout-disabled checks passed. Local-only statements below describe the original delivery stage.

The owner asked to finish the free-release notice and add the privacy page/link. The customer-facing source is [PrivacyPage.tsx](../../src/privacy/PrivacyPage.tsx), served at `/privacy/`; the version date is **12 December 2026**. It contains no owner worksheet labels or draft placeholders. This is the notice for the actual free release, rather than the longer future-payment draft.

The full text is prerendered, survives client hydration, works without JavaScript and is included in the existing offline precache. `/privacy` redirects to `/privacy/`, and `/privacy/index.html` is recognised. It uses the root web-app identity, a canonical URL and the existing utility-page noindex policy. The 21 game/discovery URLs remain the sitemap set; no production indexing setting was changed.

Findable links are present in the **Home footer**, **Profile's account introduction**, **Settings**, and the **Discover/guide/article footer**. Profile's link appears before sign-in entry. Scoped privacy styles preserve the approved game and Solitaire composition. Customer text covers:

- Approved Uxillary controller, postal/email/phone/website details.
- Local saves, earned records, preferences, offline files, export limitations and browser-data deletion.
- Essential hosting/security requests despite guest play; analytics disabled and no advertising profiles.
- Optional email-code accounts/private profiles only where offered; no public directory or released cloud saves.
- Support mail through Cloudflare routing to Proton, limited information, support/privacy response times.
- Purpose/basis mapping in context: requested account/service, proportionate hosting/security and support interests, applicable legal duties and restricted test verification.
- Provider recipients, overseas processing, published contractual safeguards and contact for copies; no invented UK-only processing or claim that a provider audit/individual agreement has been newly completed.
- Approved retention: local user control, account lifetime/deletion, ordinary support normally 12 months after closure, routine application logs up to 30 days, seven verified encrypted snapshots/max 30 days with disconnected-media/recovery limits, test-data review within 30 days after acceptance. Provider security/legal retention is distinguished from operator policy.
- Rights, objection/consent withdrawal where applicable, ICO complaints, younger-player plain-language advice and changes.
- Disabled live purchases, limited real personal information in Stripe tests, and an updated notice before future paid customisation or cloud saves.

The owner clarified that optional purchases for profiles/collections remain intended, without affecting core gameplay or giving paid advantages. They are **not cancelled by the free release**. This page does not enable them. The existing payment/catalogue/verification foundations are preserved, and live checkout remains disabled. No new infrastructure subscription or service was added.

## Source and operation review

Provider pages checked on 12 December 2026:

- [Supabase DPA](https://supabase.com/legal/customer-resources/data-processing-addendum), including incorporation in service terms and the UK Addendum.
- [Cloudflare DPA](https://www.cloudflare.com/cloudflare-customer-dpa/), including restricted-transfer clauses/UK Addendum; [privacy policy](https://www.cloudflare.com/privacypolicy/).
- [Proton Mail privacy](https://proton.me/mail/privacy-policy): external-mail metadata, handling and stated storage locations. The public notice does not promise end-to-end encryption for external email.
- [UK international-transfer/adequacy explanation](https://www.gov.uk/government/publications/uk-approach-to-international-data-transfers/international-data-transfers-building-trust-delivering-growth-and-firing-up-innovation) and [ICO adequacy information](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/international-transfers/adequacy-regulations/is-the-restricted-transfer-covered-by-adequacy-regulations).
- [ICO privacy-information checklist](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/the-right-to-be-informed/what-privacy-information-should-we-provide/): the direct page still returned maintenance; the established disclosure checklist and current provider/source facts were used. No claim that the maintenance page verified substantive wording.

Continue the scoped [support-case closure/retention workflow](ZP11-RETENTION.md#proton-support-correspondence). It is a manual operator policy, not an asserted Proton automation or a rule deleting all Uxillary mail. Necessary legal holds are limited/documented. Maintain the provider/account configuration record and respond to safeguard/rights requests through the approved support address. This work does not sign new provider agreements or inspect/change unrelated mailbox contents.

The previous [payment/privacy draft](ZP11-PRIVACY-DRAFT.md) remains historical preparation for future commerce. Its real-payment accounting, live-sale classification and digital-content decisions must be resolved before those features open, not inserted as unfinished labels in the free page.

## Verification

Evidence is isolated in [privacy-free-release-20261212](evidence/privacy-free-release-20261212/). The dedicated browser check verifies no-JavaScript content, all four entry links, hydrated routing, 1280/390/320 widths, enlarged text, in-page links and offline reload; two actual screenshots were inspected. Unit/SEO checks cover the additional route and alias while retaining private/preview noindex. Required Solitaire and existing all-game/editorial regressions are recorded there.

The page is implemented in the local release candidate. **No public deployment, production migration or live-checkout activation was performed.** Its public URL will stop returning the previously observed 404 when the reviewed release is deployed. No additional seller/support detail is needed to complete this free-release copy.
