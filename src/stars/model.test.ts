import test from 'node:test'
import assert from 'node:assert/strict'
import { nextStarStage, starPrice, starStage, starStages, validStarCount } from './model.ts'

test('badge evolution has deterministic boundaries and no badge without verified stars', () => {
  for (const count of [-1, 0, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) assert.equal(starStage(count), null)
  for (const [count, stage] of [[1, 'amber'], [2, 'rose-quartz'], [4, 'aquamarine'], [5, 'emerald'], [8, 'opal'], [9, 'opal'], [10, 'nova'], [11, 'nova'], [12, 'moonstone'], [99, 'polaris'], [100, 'celestial'], [101, 'celestial']] as const) assert.equal(starStage(count)?.id, stage)
  assert.equal(validStarCount(0), true)
  for (const count of [undefined, null, '10', -1, 2.5, Infinity]) assert.equal(validStarCount(count), false)
})

test('20 distinct ordered forms retain original anchors and calculate the next milestone honestly', () => {
  assert.equal(starStages.length, 20)
  assert.equal(new Set(starStages.map(stage => stage.id)).size, 20)
  for (let i = 1; i < starStages.length; i++) assert.ok(starStages[i].minimum > starStages[i - 1].minimum)
  assert.equal(nextStarStage(0)?.id, 'amber')
  assert.equal(nextStarStage(1)?.id, 'rose-quartz')
  assert.equal(nextStarStage(10)?.minimum, 12)
  assert.equal(starPrice(nextStarStage(10)!.minimum - 10), '£4')
  assert.equal(starPrice(100), '£200')
  assert.equal(nextStarStage(100), null)
  assert.equal(nextStarStage(-1), null)
})
