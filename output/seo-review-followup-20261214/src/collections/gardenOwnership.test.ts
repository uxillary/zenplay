import test from 'node:test'
import assert from 'node:assert/strict'
import { gardenBundleOffer } from '../../supabase/functions/_shared/supportOffers.ts'
import { gardenIsEquipped, gardenOfflineWindow, hasGardenLease, verifyGardenSnapshot } from './gardenOwnership.ts'

test('one verified bundle covers its materials; selection, earned records and another account cannot prove ownership', () => {
  const product = gardenBundleOffer.productId
  assert.equal(gardenIsEquipped(null, 'a', product, 1000), false)
  assert.equal(verifyGardenSnapshot('a', [{ productId: 'laurel-back', paymentId: 'earned' }], 1000), null)
  const lease = verifyGardenSnapshot('a', [{ productId: product, paymentId: 'server-payment' }], 1000)
  assert.equal(gardenIsEquipped(lease, 'a', product, 1000), true)
  assert.equal(gardenIsEquipped(lease, 'b', product, 1000), false)
  assert.equal(gardenIsEquipped(lease, null, product, 1000), false)
  assert.equal(gardenIsEquipped(lease, 'a', null, 1000), false)
  assert.equal(verifyGardenSnapshot('a', [], 2000), null, 'Refunded/absent entitlement clears the lease')
})
test('same-session offline permission expires and rejects clock reversal or invalid times', () => {
  const lease = { accountId: 'a', paymentId: 'verified', verifiedAt: 1000 }
  assert.equal(hasGardenLease(lease, 'a', 1000 + gardenOfflineWindow - 1), true)
  for (const now of [999, 1000 + gardenOfflineWindow, NaN, Infinity]) assert.equal(hasGardenLease(lease, 'a', now), false)
  assert.equal(hasGardenLease(null, 'a', 2000), false, 'Reload starts without memory proof')
})
