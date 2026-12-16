export const profileTermsVersion = 'meadow-gbp2-20261212-v1'
export const validProfileConsent = (value: unknown): boolean => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const consent = value as Record<string,unknown>
  return Object.keys(consent).length === 2 && consent.version === profileTermsVersion && consent.immediateDelivery === true
}
// Preserve this version's content for confirmations. A changed contract needs a
// new version/offer; do not rewrite a contract already accepted by a customer.
export const profilePurchaseTerms = `ZenPlay — Meadow profile frame
Terms version: ${profileTermsVersion}
Current availability: TEST ONLY. Live checkout is disabled. Test payments take no real money.
Seller: Adam Johnston trading as Uxillary
14 Haughgate Terrace, Leven, KY8 4RZ, Scotland, United Kingdom
support@adamj.link | +44 7850 478575 | https://adamj.link

Product and price: one Meadow frame for your private ZenPlay profile, GBP 2 total, one-time payment. No subscription, delivery charge or gameplay advantage. Uxillary has confirmed it is not VAT-registered; no VAT is charged. This is digital profile decoration, not a physical product, donation, investment or chance-based reward.
Eligibility: UK residents aged 18 or over authorised to use their payment method. UK billing address required. These declarations do not independently verify age or residence.
Ordering: sign into the account that should own the frame, review the item/price/terms, confirm immediate delivery, then use Stripe-hosted Checkout to review and pay. Correct mistakes before paying; leaving Checkout does not confirm payment. Check your account before retrying a pending payment. A temporary authorisation is not a completed charge.
Delivery: ownership is added to that account after server-confirmed payment, then choose Equip on Profile. Immediate delivery does not waive your cancellation/refund rights. If confirmation is delayed, use Check frame or contact support before paying again.
Compatibility: the current ZenPlay website in a supported modern browser, an account and internet access for purchase, restoration and verification. The frame decorates your private profile only. Each device/browser equips separately. Offline or unverified sessions show the standard free appearance. Core games, hints, accessibility features, saves and earned rewards remain free and independent. Cloud-save sync is not included.
Access: a non-transferable account cosmetic while the supported ZenPlay service is available, with no promise of a perpetual service, public profile, resale, cash value or future features. Ask support about lost account access, a material compatibility change or withdrawal of the cosmetic; statutory remedies are unaffected.
Refunds: request a full refund without giving a reason within 14 calendar days of payment. Immediate access does not remove this promise or statutory rights. Email support@adamj.link or contact us by post/phone with your payment reference, approximate date and amount. No processing fee is deducted. Free play is unchanged by a refund. Any refund suspends the paid frame; open/lost disputes also suspend it, and resolved/won disputes restore only when no other blocker remains. Outside 14 days, contact us about faults, duplicates or other concerns; statutory rights are unaffected.
Support: acknowledgement target two working days; refund decision target five working days after enough information; approved refund submitted within five working days. Working days are Monday-Friday excluding Scottish bank holidays. Legal deadlines take priority. Refunds normally use the original payment method; bank posting time is outside our control. A test refund does not credit a real bank account.
Cancellation form (optional): To Adam Johnston trading as Uxillary, at the address/email above: I give notice that I cancel my purchase of Meadow profile frame. Ordered/paid on: ____. Payment reference: ____. Customer name: ____. Customer address/email: ____. Date: ____. Signature only if on paper. Any clear cancellation request is accepted; this form is not mandatory.
Privacy: account ID, offer, minimal payment/refund/dispute facts and provider references support delivery, restoration, fraud prevention and financial records. Stripe handles billing/card details; ZenPlay does not receive full card details. Routine support correspondence is normally retained 12 months after closure; necessary real accounting records normally five years after the relevant 31 January filing deadline, subject to exceptions/holds. Local encrypted backups rotate seven snapshots with a 30-day maximum. Account deletion does not itself refund or erase required financial records. Contact support for privacy requests. Full payment privacy wording must be published before live sale.
Language: English. Your statement may show ADMJSKI and Stripe receipts may show Uxillary. Keep a saved copy of these terms and your verified payment confirmation. Never send card details, passwords or sign-in codes to support.
`
