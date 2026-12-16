import test from 'node:test'
import assert from 'node:assert/strict'
import { appearanceAvailable, sameAppearance, type StarAppearance } from './appearance.ts'

const automatic: StarAppearance = {worn: null, setting: 'classic', accent: true, visible: true}
test('appearance history distinguishes automatic, hidden and explicitly worn choices', () => {
  assert.equal(sameAppearance(automatic, {...automatic}), true)
  for (const changed of [{worn:'amber'}, {setting:'honey'}, {accent:false}, {visible:false}]) {
    assert.equal(sameAppearance(automatic, {...automatic, ...changed}), false)
  }
  assert.equal(appearanceAvailable(0, automatic), true)
  assert.equal(appearanceAvailable(0, {...automatic, visible:false}), true)
})

test('restoring an appearance requires a valid fresh quantity for both its form and setting', () => {
  const remembered: StarAppearance = {...automatic, worn:'polaris', setting:'glass'}
  assert.equal(appearanceAvailable(75, remembered), true)
  assert.equal(appearanceAvailable(74, remembered), false)
  assert.equal(appearanceAvailable(34, {...remembered, worn:'amber'}), false)
  assert.equal(appearanceAvailable(100, {...remembered, worn:'forged'}), false)
  assert.equal(appearanceAvailable(100, {...automatic, setting:'forged'}), false)
  for (const count of [-1, 1.5, NaN, Infinity]) assert.equal(appearanceAvailable(count, automatic), false)
})
