import test from 'node:test'
import assert from 'node:assert/strict'
import {formConstellation} from './constellation.ts'

test('constellation grows with real named-form thresholds independently of the worn favourite',()=>{
  assert.equal(formConstellation(0,null)?.collected,0)
  assert.equal(formConstellation(15,'amber')?.collected,10)
  assert.equal(formConstellation(52,'amber')?.collected,17)
  const worn=formConstellation(52,'amber')!
  assert.equal(worn.marks.filter(mark=>mark.selected).length,1)
  assert.equal(worn.marks.find(mark=>mark.selected)?.stage.id,'amber')
  assert.deepEqual(worn.marks.filter(mark=>mark.checkpoint&&mark.collected).map(mark=>mark.stage.id),['emerald','amethyst','starlight'])
  assert.equal(formConstellation(52,'celestial')?.marks.some(mark=>mark.selected),false)
})
test('refunds remove unavailable constellation marks and completion is finite',()=>{
  assert.equal(formConstellation(14,'amethyst')?.collected,9)
  assert.equal(formConstellation(14,'amethyst')?.marks.some(mark=>mark.selected),false)
  assert.equal(formConstellation(99,'amber')?.complete,false)
  assert.equal(formConstellation(100,'amber')?.complete,true)
  assert.equal(formConstellation(125,'amber')?.collected,20)
  for(const count of [-1,NaN,Infinity,1.5])assert.equal(formConstellation(count,null),null)
})
