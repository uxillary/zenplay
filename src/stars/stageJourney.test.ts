import test from 'node:test'
import assert from 'node:assert/strict'
import {stageJourney} from './stageJourney.ts'
import {purchaseReveal} from './collection.ts'

test('stage journey measures each real transformation interval, including the first and final forms',()=>{
  const first=stageJourney(0)!
  assert.equal(first.current,null);assert.equal(first.next?.id,'amber');assert.equal(first.total,1)
  const nova=stageJourney(9)!
  assert.equal(nova.current?.id,'opal');assert.equal(nova.next?.id,'nova');assert.equal(nova.gained,1);assert.equal(nova.total,2);assert.equal(nova.remaining,1)
  const nearEnd=stageJourney(99)!
  assert.equal(nearEnd.gained,24);assert.equal(nearEnd.total,25);assert.equal(nearEnd.remaining,1)
  assert.equal(stageJourney(100)?.complete,true);assert.equal(stageJourney(125)?.next,null)
  for(const count of [-1,NaN,1.5,Infinity])assert.equal(stageJourney(count),null)
})
test('purchase reveal attributes only its recorded quantity, even when another verified purchase arrived concurrently',()=>{
  assert.equal(purchaseReveal(76,9,1,'paid')?.stage.id,'nova')
  assert.equal(purchaseReveal(76,10,1,'paid')?.unlocked,false)
  assert.equal(purchaseReveal(14,9,6,'refunded'),null)
  assert.equal(purchaseReveal(100,0,100,'forged'),null)
  assert.equal(purchaseReveal(101,100,1,'paid')?.unlocked,false)
})
