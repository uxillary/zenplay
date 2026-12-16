import { profileStarOffer } from './profileStars.ts'
export { profileStarOffer } from './profileStars.ts'

export const supportOffers = {
  support_2_gbp: { amountMinor: 200, currency: 'gbp', priceSecret: 'STRIPE_PRICE_SUPPORT_2_GBP' },
  support_5_gbp: { amountMinor: 500, currency: 'gbp', priceSecret: 'STRIPE_PRICE_SUPPORT_5_GBP' },
  support_10_gbp: { amountMinor: 1000, currency: 'gbp', priceSecret: 'STRIPE_PRICE_SUPPORT_10_GBP' },
} as const

export type SupportOfferId = keyof typeof supportOffers

export const isSupportOfferId = (value: unknown): value is SupportOfferId =>
  typeof value === 'string' && Object.hasOwn(supportOffers, value)

// Original CSS-only profile artwork. This pilot is exclusively a test-mode offer.
export const legacyProfileFrameOffer = {
  id: 'profile_meadow_gbp', productId: 'profile-meadow', name: 'Meadow profile frame',
  amountMinor: 199, currency: 'gbp', priceSecret: 'STRIPE_PRICE_PROFILE_MEADOW_GBP',
} as const
export const profileFrameOffer = {
  id: 'profile_meadow_2_gbp', productId: 'profile-meadow', name: 'Meadow profile frame',
  amountMinor: 200, currency: 'gbp', priceSecret: 'STRIPE_PRICE_PROFILE_MEADOW_2_GBP',
} as const
// Local-loopback qualification only. Hosted Checkout rejects this offer by default.
export const gardenBundleOffer = {
  id: 'collection_english_garden_gbp', productId: 'collection-english-garden', name: 'English Garden collection',
  amountMinor: 400, currency: 'gbp', priceSecret: 'STRIPE_PRICE_ENGLISH_GARDEN_GBP',
} as const
export const gardenTermsVersion = 'english-garden-gbp4-test-20261212-v1'
export const paymentOffers = { ...supportOffers, [profileFrameOffer.id]: profileFrameOffer, [legacyProfileFrameOffer.id]: legacyProfileFrameOffer, [gardenBundleOffer.id]: gardenBundleOffer, [profileStarOffer.id]: profileStarOffer } as const
export type PaymentOfferId = keyof typeof paymentOffers
export const isPaymentOfferId = (value: unknown): value is PaymentOfferId =>
  typeof value === 'string' && Object.hasOwn(paymentOffers, value)
