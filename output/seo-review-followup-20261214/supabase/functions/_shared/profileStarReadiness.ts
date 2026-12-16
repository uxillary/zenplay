import { liveStarPurchaseTerms, liveStarTermsVersion, testStarPurchaseTerms, starTestTermsVersion } from './profileStarTerms.ts'

export type StarControl = {
  test_checkout_enabled: boolean; live_checkout_enabled: boolean
  test_terms_version: string; live_terms_version: string
  test_terms_text: string; live_terms_text: string
}
type Offer = { amount_minor: number; currency: string; product_id: string; qualified: boolean; live_qualified: boolean; live_terms_version: string | null }
// A client flag can display the collection, but cannot open a server offer.
export const starCheckoutReady = (live: boolean, environment: string | undefined, control: StarControl | null, offer: Offer | null) =>
  environment === 'true' && !!control && !!offer && offer.amount_minor === 200 && offer.currency === 'GBP' && offer.product_id === 'profile-stars'
    && (live ? control.live_checkout_enabled && offer.live_qualified && offer.live_terms_version === liveStarTermsVersion
      && control.live_terms_version === liveStarTermsVersion && control.live_terms_text === liveStarPurchaseTerms
      : control.test_checkout_enabled && offer.qualified && control.test_terms_version === starTestTermsVersion && control.test_terms_text === testStarPurchaseTerms)
