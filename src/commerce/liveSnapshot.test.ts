import test from 'node:test'
import assert from 'node:assert/strict'
import {validateLiveSnapshot} from './liveSnapshot.ts'
test('live browser restoration rejects test snapshots and malformed ownership',()=>{
  assert.deepEqual(validateLiveSnapshot({mode:'live',payments:[],entitlements:[]}),{payments:[],entitlements:[]})
  for(const value of [{payments:[],entitlements:[]},{mode:'test',payments:[],entitlements:[]},{mode:'live',payments:[{id:'test-payment',provider_livemode:false}],entitlements:[]},{mode:'live',payments:[],entitlements:[{productId:'profile-meadow'}]}])assert.throws(()=>validateLiveSnapshot(value))
})
