import { profileFrameOffer, purchasedOwnership, type PurchasedEntitlement } from './catalogue.ts'

export const profileAppearanceKey = (accountId: string) => `zenplay-profile-appearance/${accountId}`
// Selection is a preference, never a grant. Exported/imported game progress is not consulted.
export const verifiedProfileFrame = (selection: string | null, entitlements: readonly PurchasedEntitlement[], online: boolean) =>
  selection === profileFrameOffer.productId && purchasedOwnership(entitlements, selection, online) ? selection : null
