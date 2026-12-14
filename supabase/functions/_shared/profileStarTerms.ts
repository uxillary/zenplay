export const legacyLiveStarTermsVersion = 'profile-stars-live-gbp2-20261214-v1'
export const legacyStarTestTermsVersion = 'profile-stars-test-gbp2-20261214-v1'
const legacyContract = `ZenPlay — one decorative profile star
Seller: Adam Johnston trading as Uxillary
14 Haughgate Terrace, Leven, KY8 4RZ, Scotland, United Kingdom
support@adamj.link | +44 7850 478575 | https://adamj.link

Product and total price: ONE decorative star for the signed-in account, GBP 2 total, once. No subscription or delivery charge. Uxillary has confirmed it is not VAT-registered; no VAT is charged. Each separate confirmed purchase adds one star. Stars are profile decoration, not game currency, a donation, an investment, a chance-based prize or a measure of playing skill. They cannot be spent, transferred, resold or exchanged for money.
Eligibility: UK residents aged 18 or over who are authorised to use the payment method; a UK billing address is required. These declarations do not independently verify age or residence. Stripe hosts payment and ZenPlay never receives full card details. A rejected payment can leave a temporary bank authorisation.
Ordering: sign into the intended account, review this product, total price and terms, request immediate delivery, then review and pay in Stripe Checkout. Correct errors before paying. Returning from checkout or a pending authorisation does not prove payment. Restore/check stars before retrying an uncertain order; unfinished checkouts are resumed rather than charged twice.
Delivery: one star is added automatically after a verified payment event. The profile badge evolves according to the verified total. No expiry from time away; access lasts while the supported ZenPlay service is available, with no promise of perpetual service or future forms. Purchase, display and restoration require the same account, the current ZenPlay website in a supported modern browser, internet access and fresh verification. Offline, signed-out or unverified sessions show the free profile appearance. Local profile/game exports cannot prove or transfer ownership. Cloud-save sync and public profiles are not included.
Evolution schedule (owned stars): Amber 1; Rose Quartz 2; Peridot 3; Aquamarine 4; Emerald 5; Garnet 6; Opal 8; Nova 10; Moonstone 12; Amethyst 15; Sapphire 18; Tourmaline 22; Aurora 26; Solstice 30; Starlight 35; Eclipse 40; Nebula 50; Supernova 60; Polaris 75; Celestial 100. At GBP 2 each the last form costs GBP 200 in total. Buying beyond 100 increases the count but unlocks no additional form. You can preview all forms without purchasing. Games, hints, accessibility, local saves and earned rewards remain free and independent.
Refunds and cancellation: request a full, no-reason refund within 14 calendar days of payment. Immediate delivery does not waive cancellation or refund rights. No processing fee is deducted. Any refund, including a partial refund, suspends the ONE star from that payment; other purchases are unaffected. An open or lost dispute also suspends its star. A won dispute restores it only if no refund or other blocking dispute remains. A reduced total can move the badge to an earlier form. Contact support about faults, duplicates, lost access, compatibility changes or service withdrawal at any time; statutory rights are unaffected.
Contact/cancellation: email support@adamj.link or use the postal address/phone above with the payment reference, date and amount. Optional cancellation form: To Adam Johnston trading as Uxillary at the contact details above: I cancel my profile star purchase. Ordered/paid on: ____. Payment reference: ____. Name: ____. Address/email: ____. Date: ____. Signature only on paper. Any clear cancellation request is accepted.
Support targets: acknowledgement within two working days; refund decision within five working days after sufficient information; approved refund submitted within five working days. Working days exclude weekends and Scottish bank holidays. Legal deadlines take priority; bank posting times are outside our control. Refunds normally use the original payment method.
Privacy: account identifier, order, accepted contract version, minimal payment/refund/dispute facts and provider references support delivery, restoration, security and financial records. Necessary accounting records are retained under the published privacy policy, normally five years after the relevant 31 January filing deadline, subject to exceptions and holds; routine support normally 12 months after closure. Account deletion does not issue a refund or erase required financial records. See https://playadfree.games/privacy/ and contact support for privacy requests. Never send card details, passwords or sign-in codes.
Language: English. Your statement may show ADMJSKI and Stripe receipts may show Uxillary. Save these terms and your account order confirmation. A Stripe receipt is separate from the full purchase contract.
`
// Freeze every accepted version. A contract change requires a new version/hash.
export const legacyLiveStarPurchaseTerms = `Terms version: ${legacyLiveStarTermsVersion}\n${legacyContract}`
export const legacyTestStarPurchaseTerms = `TEST ONLY — no real charge. Terms version: ${legacyStarTestTermsVersion}\n${legacyContract}`
export const validStarConsent = (value: unknown, version: string) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const consent = value as Record<string, unknown>
  return Object.keys(consent).length === 2 && consent.version === version && consent.immediateDelivery === true
}

// v1 remains frozen above and in every earlier order. These terms apply only to new orders.
export const liveStarTermsVersion = 'profile-stars-live-gbp2-20261214-v2'
export const starTestTermsVersion = 'profile-stars-test-gbp2-20261214-v2'
const contract = legacyContract
  .replace('ZenPlay — one decorative profile star', 'ZenPlay — decorative profile stars')
  .replace('ONE decorative star for the signed-in account, GBP 2 total, once.', 'Choose 1–25 decorative stars for the signed-in account, GBP 2 per star, once. Total price is the chosen quantity multiplied by GBP 2, from GBP 2 to GBP 50, shown before payment.')
  .replace('Each separate confirmed purchase adds one star.', 'Each verified purchase adds exactly the chosen quantity. There are no quantity discounts or random bonuses.')
  .replace('one star is added automatically', 'the purchased quantity is added automatically')
  .replace('The profile badge evolves according to the verified total.', 'The profile badge evolves according to the verified total. You may wear any unlocked earlier form or auto-evolve, and optionally match its profile accent. Appearance and pinned-goal choices are saved on this device for the account; they do not grant ownership. A downloadable profile card is a personal image, not proof of ownership.')
  .replace('Any refund, including a partial refund, suspends the ONE star from that payment; other purchases are unaffected.', 'Refunds remove one star for every GBP 2 cumulatively refunded from that order, rounded up for a part-star refund, capped at the purchased quantity. For example, a GBP 2 refund from a five-star GBP 10 order removes one star; GBP 2.01 removes two. Earlier v1 orders retain their original any-refund-removes-one-star terms. Other purchases are unaffected.')
  .replace('An open or lost dispute also suspends its star. A won dispute restores it only if no refund or other blocking dispute remains.', 'An open or lost dispute suspends every star from that order. A won dispute restores only its unrefunded stars if no other blocking dispute remains.')
export const liveStarPurchaseTerms = `Terms version: ${liveStarTermsVersion}\n${contract}`
export const testStarPurchaseTerms = `TEST ONLY — no real charge. Terms version: ${starTestTermsVersion}\n${contract}`
