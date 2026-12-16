import test from 'node:test'
import assert from 'node:assert/strict'
import { chapterRewards } from './chapterProgress.ts'

test('chapter rewards describe actual five-form collections and exact remaining stars',()=>{
  const rewards=chapterRewards(14)
  assert.deepEqual(rewards.map(reward=>reward.reached),[5,4,0,0])
  assert.deepEqual(rewards.map(reward=>reward.remaining),[0,1,21,86])
  assert.deepEqual(rewards.map(reward=>reward.unlocked),[true,false,false,false])
  assert.equal(chapterRewards(15)[1].unlocked,true)
  assert.equal(chapterRewards(100).every(reward=>reward.unlocked&&reward.reached===5),true)
  assert.equal(chapterRewards(99)[3].unlocked,false)
  assert.equal(new Set(rewards.flatMap(reward=>reward.forms.map(form=>form.id))).size,20)
})
test('unverified or invalid quantities never imply a collected reward or account-specific remaining cost',()=>{
  for(const count of [null,-1,1.5,NaN,Infinity])for(const reward of chapterRewards(count)){
    assert.equal(reward.checked,false);assert.equal(reward.unlocked,false);assert.equal(reward.reached,0);assert.equal(reward.remaining,null)
  }
  assert.equal(chapterRewards(0)[0].remaining,5)
})
