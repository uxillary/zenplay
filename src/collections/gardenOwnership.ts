import { gardenBundleOffer } from '../../supabase/functions/_shared/supportOffers.ts'
import type { PurchasedEntitlement } from '../commerce/catalogue.ts'

// Memory only: do not serialise a lease or accept one from storage/imports.
export type GardenLease = { accountId: string; verifiedAt: number; paymentId: string; expiresAt?: number }
export const gardenOfflineWindow = 24 * 60 * 60 * 1000
export const gardenSelectionKey = (id: string) => `zenplay-garden-selection/${id}`
export const verifyGardenSnapshot = (accountId: string, entitlements: readonly PurchasedEntitlement[], now: number): GardenLease | null => {
  const entitlement = entitlements.find(item => item.productId === gardenBundleOffer.productId && item.paymentId)
  return entitlement ? { accountId, verifiedAt: now, paymentId: entitlement.paymentId } : null
}
export const hasGardenLease = (lease: GardenLease | null, accountId: string | null, now: number): boolean =>
  !!lease && !!accountId && lease.accountId === accountId && Number.isFinite(now) && Number.isFinite(lease.verifiedAt) && now >= lease.verifiedAt - (lease.expiresAt ? 300000 : 0) && now < (lease.expiresAt ?? lease.verifiedAt + gardenOfflineWindow)
export const gardenIsEquipped = (lease: GardenLease | null, accountId: string | null, selection: string | null, now: number): boolean =>
  selection === gardenBundleOffer.productId && hasGardenLease(lease, accountId, now)
