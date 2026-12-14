import test from 'node:test'
import assert from 'node:assert/strict'
import { createGardenOwnershipHandler } from './handler.ts'
const request = (body: unknown = {}, origin?: string) => new Request('http://localhost/ownership', { method: 'POST', headers: origin ? { Origin: origin } : {}, body: JSON.stringify(body) })
test('offline ownership uses only the authenticated caller and filters unrelated products', async () => {
  const handler = createGardenOwnershipHandler({ authenticate: async () => 'owner', readEntitlements: async id => { assert.equal(id, 'owner'); return [{ productId: 'profile-meadow', paymentId: 'other' }, { productId: 'collection-english-garden', paymentId: 'paid' }] }, signReceipt: async (id, rows) => { assert.equal(id, 'owner'); assert.equal(rows.length, 1); return 'signed-proof' } })
  const response = await handler(request())
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await response.json(), { payments: [], entitlements: [{ productId: 'collection-english-garden', paymentId: 'paid' }], gardenReceipt: 'signed-proof', mode: 'test' })
  for (const body of [{ accountId: 'other' }, { owned: true }, { productId: 'profile-meadow' }, []]) assert.equal((await handler(request(body))).status, 400)
  assert.equal((await handler(request({}, 'https://untrusted.example'))).status, 403)
})
test('missing auth/signing and service failures cannot issue a proof', async () => {
  let signs = 0
  const deps = { authenticate: async (): Promise<string | null> => null, readEntitlements: async () => [], signReceipt: async () => { signs++; return 'proof' } }
  assert.equal((await createGardenOwnershipHandler(deps)(request())).status, 401); assert.equal(signs, 0)
  assert.equal((await createGardenOwnershipHandler({ ...deps, authenticate: async () => 'owner', signReceipt: async () => null })(request())).status, 503)
  assert.equal((await createGardenOwnershipHandler({ ...deps, authenticate: async () => 'owner', readEntitlements: async () => { throw Error('failed') } })(request())).status, 503)
})
