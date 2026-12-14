import test from 'node:test'
import assert from 'node:assert/strict'
import { createCommerceReadHandler } from './handler.ts'
const request = (body: object = {}) => new Request('https://fixture.test', { method: 'POST', body: JSON.stringify(body) })

test('old confirmation lookup scopes an order reference to the authenticated account and mode',async()=>{
 const calls:unknown[]=[]
 const id='00000000-0000-4000-8000-000000000001'
 const handler=createCommerceReadHandler({mode:'live',authenticate:async()=> 'account-a',readPayments:async()=>assert.fail(),readEntitlements:async()=>assert.fail(),readStarConfirmation:async(account,order)=>{calls.push([account,order]);return null}})
 assert.equal((await handler(request({orderId:id,accountId:'account-b'}))).status,400)
 assert.equal((await handler(request({orderId:'invalid'}))).status,400)
 const response=await handler(request({orderId:id}));assert.equal(response.status,404)
 assert.deepEqual(calls,[['account-a',id]])
 assert.equal(response.headers.get('Cache-Control'),'no-store')
})
test('payment restoration uses the verified identity only and never caches records', async () => {
  const calls: string[] = []
  const handler = createCommerceReadHandler({ authenticate: async () => 'account-a',
    readPayments: async id => { calls.push(id); return [] }, readEntitlements: async id => { calls.push(id); return [] } })
  assert.equal((await handler(request({ accountId: 'account-b' }))).status, 400)
  assert.deepEqual(calls, [])
  const response = await handler(request())
  assert.equal(response.headers.get('Cache-Control'), 'no-store')
  assert.deepEqual(await response.json(), { payments: [], entitlements: [] })
  assert.deepEqual(calls, ['account-a', 'account-a'])
})
test('anonymous, invalid origin and unavailable ledger cannot restore entitlements', async () => {
  const handler = createCommerceReadHandler({ authenticate: async () => null, readPayments: async () => assert.fail(), readEntitlements: async () => assert.fail() })
  assert.equal((await handler(request())).status, 401)
  assert.equal((await handler(new Request('https://fixture.test', { method: 'POST', headers: { Origin: 'https://other.test' }, body: '{}' }))).status, 403)
  const failed = createCommerceReadHandler({ authenticate: async () => 'a', readPayments: async () => { throw Error('private database detail') }, readEntitlements: async () => [] })
  const response = await failed(request())
  assert.equal(response.status, 503)
  assert.equal((await response.text()).includes('private database detail'), false)
})
