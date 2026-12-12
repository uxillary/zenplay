import test from 'node:test'
import assert from 'node:assert/strict'
import { profileAppearanceKey, verifiedProfileFrame } from './profileAppearance.ts'
test('profile selection needs current online ownership and stays outside earned equipment', () => {
  const owned = [{ productId: 'profile-meadow', paymentId: 'server-payment' }]
  assert.equal(verifiedProfileFrame('profile-meadow', [], true), null)
  assert.equal(verifiedProfileFrame('profile-meadow', owned, false), null)
  assert.equal(verifiedProfileFrame('profile-meadow', owned, true), 'profile-meadow')
  assert.equal(verifiedProfileFrame('laurel-back', owned, true), null)
  assert.notEqual(profileAppearanceKey('a'), profileAppearanceKey('b'))
  assert.equal(verifiedProfileFrame('profile-meadow', [], true), null, 'revoked ownership defeats a saved equip choice')
})
