import test from 'node:test'
import assert from 'node:assert/strict'
import { contentOrigin, cosmeticProposals, purchasedOwnership } from './catalogue.ts'
test('free, earned and commercial records have independent origins', () => {
  assert.equal(contentOrigin('classic'), 'free'); assert.equal(contentOrigin('heritage'), 'free')
  assert.equal(contentOrigin('laurel-back'), 'earned'); assert.equal(contentOrigin('collection-pilot'), 'purchased')
  assert.equal(contentOrigin('unrecognised'), 'unknown')
  assert.ok(cosmeticProposals.every(item => !item.purchasable && !item.rewardIds.length))
})
test('purchase ownership needs a verified account projection and an online check', () => {
  assert.equal(purchasedOwnership([], 'collection-pilot', true), false)
  assert.equal(purchasedOwnership([{ productId: 'collection-pilot', paymentId: 'verified-fixture' }], 'collection-pilot', true), true)
  assert.equal(purchasedOwnership([{ productId: 'collection-pilot', paymentId: 'verified-fixture' }], 'collection-pilot', false), false)
})
