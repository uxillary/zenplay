import test from 'node:test'
import assert from 'node:assert/strict'
import {createCommerceReadHandler} from '../read-commerce/handler.ts'
test('live browser preflight returns CORS before any authentication or data access',async()=>{
  const handler=createCommerceReadHandler({mode:'live',authenticate:async()=>assert.fail('preflight must not authenticate'),readPayments:async()=>assert.fail(),readEntitlements:async()=>assert.fail()})
  const response=await handler(new Request('https://project/functions/v1/read-profile-commerce',{method:'OPTIONS',headers:{Origin:'https://playadfree.games','Access-Control-Request-Headers':'authorization,apikey,content-type'}}))
  assert.equal(response.status,204);assert.equal(response.headers.get('Access-Control-Allow-Origin'),'https://playadfree.games');assert.equal(response.headers.get('Cache-Control'),'no-store')
})
