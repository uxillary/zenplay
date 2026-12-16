import { rewards } from '../rewards/catalogue.ts'
export { profileFrameOffer } from '../../supabase/functions/_shared/supportOffers.ts'
// Commercial proposals are deliberately separate from free/earned reward IDs.
export type CosmeticProduct = { id: string; name: string; proposedAmountMinor: number | null; currency: 'GBP'; qualification: 'artwork-and-rights-required'; purchasable: false; rewardIds: readonly string[] }
export const cosmeticProposals: readonly CosmeticProduct[] = [
  { id: 'collection-pilot', name: 'First artist collection', proposedAmountMinor: 299, currency: 'GBP', qualification: 'artwork-and-rights-required', purchasable: false, rewardIds: [] },
  { id: 'supporter-bundle', name: 'Supporter collection', proposedAmountMinor: null, currency: 'GBP', qualification: 'artwork-and-rights-required', purchasable: false, rewardIds: [] },
]
export const supportChoices = [{ id: 'support_2_gbp', amount: 2 }, { id: 'support_5_gbp', amount: 5 }, { id: 'support_10_gbp', amount: 10 }] as const
export type SupportChoice = typeof supportChoices[number]['id']
export type PurchasedEntitlement = { productId: string; paymentId: string }
// No local progression, import, sync document or storage cache is an input here.
// Purchased cosmetics require a fresh authenticated server read each visit/restore.
export const purchasedOwnership = (verified: readonly PurchasedEntitlement[], productId: string, online: boolean) => online && verified.some(item => item.productId === productId)
export const contentOrigin = (id: string): 'free' | 'earned' | 'purchased' | 'unknown' =>
  ['classic', 'heritage'].includes(id) ? 'free' :
    rewards.some(reward => reward.id === id) ? 'earned' :
      id === 'profile-meadow' || cosmeticProposals.some(item => item.id === id) ? 'purchased' : 'unknown'
