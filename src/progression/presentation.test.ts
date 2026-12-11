import assert from 'node:assert/strict'
import test from 'node:test'
import { rewardPlayTarget } from './presentation.ts'
import { rewards } from '../rewards/catalogue.ts'
import { emptyProgression } from './model.ts'

test('locked reward links lead to eligible play; owned cosmetics lead to a compatible game without changing any requirements', () => {
  const record = emptyProgression('player', '2026-12-11T12:00:00Z')
  for (const id of ['twilight-felt', 'porcelain-table']) assert.equal(rewardPlayTarget(rewards.find(reward => reward.id === id)!, record).href, '/daily/')
  const blueprint = rewards.find(reward => reward.id === 'blueprint-paper')!
  assert.equal(rewardPlayTarget(blueprint, record).href, '/games/fifteen/')
  record.observations.improvedGames = ['fifteen']
  assert.equal(rewardPlayTarget(blueprint, record).href, '/games/pairs/')
  record.entitlements[blueprint.id] = { unlockedAt: '2026-12-11T12:00:00Z', source: 'achievement', sourceAchievement: 'personal-best-two' }
  assert.equal(rewardPlayTarget(blueprint, record).href, '/games/sudoku/')
})
