import test from 'node:test'
import assert from 'node:assert/strict'
import { gardenReceiptLifetime, gardenReceiptPayload, signGardenReceipt, verifyGardenReceipt } from '../../supabase/functions/_shared/gardenReceipt.ts'
import { createGardenReceiptSigner } from '../../supabase/functions/_shared/gardenReceiptSigner.ts'
import { cacheGardenReceipt, clearGardenReceipt, loadGardenReceipt, rememberedGardenAccountKey } from './gardenReceiptCache.ts'
const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
const privateKey = await crypto.subtle.exportKey('jwk', pair.privateKey), publicKey = await crypto.subtle.exportKey('jwk', pair.publicKey)
const keys = { 'test-v1': publicKey }, now = 1800000000000
const entitlements = [{ productId: 'collection-english-garden', paymentId: 'verified-payment' }]
const payload = gardenReceiptPayload('account-a', entitlements, now)
const token = await signGardenReceipt(payload, 'test-v1', privateKey)
const store = () => {
  const map = new Map<string, string>()
  return { getItem: (key: string) => map.get(key) ?? null, setItem: (key: string, value: string) => { map.set(key, value) }, removeItem: (key: string) => { map.delete(key) } }
}
test('signed ownership survives a new cache reader for the same account for 30 days', async () => {
  const storage = store()
  assert.equal((await cacheGardenReceipt(storage, 'account-a', token, keys, now))?.owned, true)
  assert.equal((await loadGardenReceipt(storage, 'account-a', keys, now + 24 * 3600000))?.paymentId, 'verified-payment')
  assert.equal(await loadGardenReceipt(storage, 'account-b', keys, now), null)
  assert.equal(await loadGardenReceipt(storage, 'account-a', keys, now + gardenReceiptLifetime), null)
})
test('modified, unsigned, unknown-key, wrong-account, private-key and future proofs cannot grant offline appearance', async () => {
  for (const value of [null, '{}', token + 'x', token.replace('test-v1', 'unknown'), token.split('.').slice(0, 2).join('.')]) assert.equal(await verifyGardenReceipt(value, 'account-a', keys, now), null)
  assert.equal(await verifyGardenReceipt(token, 'account-b', keys, now), null)
  assert.equal(await verifyGardenReceipt(token, 'account-a', { 'test-v1': privateKey }, now), null)
  assert.equal(await verifyGardenReceipt(token, 'account-a', keys, now - 600000), null)
  await assert.rejects(signGardenReceipt({ ...payload, mode: 'live' } as never, 'test-v1', privateKey))
  await assert.rejects(signGardenReceipt({ ...payload, expiresAt: payload.expiresAt + 1 }, 'test-v1', privateKey))
})
test('signed absence removes permission; saved older proof cannot reverse a known negative check', async () => {
  const storage = store(); await cacheGardenReceipt(storage, 'account-a', token, keys, now)
  const negative = await signGardenReceipt(gardenReceiptPayload('account-a', [], now + 1000), 'test-v1', privateKey)
  assert.equal((await cacheGardenReceipt(storage, 'account-a', negative, keys, now + 1000))?.owned, false)
  storage.setItem('zenplay-garden-receipt/account-a', token)
  assert.equal(await loadGardenReceipt(storage, 'account-a', keys, now + 2000), null)
  assert.equal(await cacheGardenReceipt(storage, 'account-a', token, keys, now + 2000), null)
})
test('sign-out clears receipt; late in-flight verification and blocked storage never persist a grant', async () => {
  const storage = store()
  assert.equal(await cacheGardenReceipt(storage, 'account-a', token, keys, now, () => false), null)
  assert.equal(storage.getItem(rememberedGardenAccountKey), null)
  await cacheGardenReceipt(storage, 'account-a', token, keys, now)
  clearGardenReceipt(storage, 'account-a')
  assert.equal(await loadGardenReceipt(storage, 'account-a', keys, now), null)
  const blocked = { getItem: () => { throw Error('blocked') }, setItem: () => { throw Error('blocked') }, removeItem: () => { throw Error('blocked') } }
  assert.equal(await cacheGardenReceipt(blocked, 'account-a', token, keys, now), null)
})
test('clock rollback is rejected; issuer is test-only and optional failures do not break account reads', async () => {
  const storage = store(); await cacheGardenReceipt(storage, 'account-a', token, keys, now)
  await loadGardenReceipt(storage, 'account-a', keys, now + 3600000)
  assert.equal(await loadGardenReceipt(storage, 'account-a', keys, now), null)
  assert.equal(await createGardenReceiptSigner('live', 'test-v1', JSON.stringify(privateKey))('account-a', entitlements), null)
  assert.equal(await createGardenReceiptSigner('test', 'test-v1', 'invalid')('account-a', entitlements), null)
  const issued = await createGardenReceiptSigner('test', 'test-v1', JSON.stringify(privateKey))('account-a', entitlements)
  assert.equal((await verifyGardenReceipt(issued, 'account-a', keys, Date.now()))?.owned, true)
})
