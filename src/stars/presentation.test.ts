import test from 'node:test'
import assert from 'node:assert/strict'
import { starStages } from './model.ts'
import { chapterComplete, favouriteStars, lightMarks, ownedStarSetting, starSettings, starStories } from './presentation.ts'
import { parseStarPreferences } from './collection.ts'
import { earnedProfileEmblems, profileEmblem } from './keepsakeModel.ts'

test('every intervening star adds one bounded light mark; named forms and the final limit stay intact', () => {
  for (const [count, filled, slots] of [[0,0,0],[6,0,1],[7,1,1],[8,0,1],[12,0,2],[13,1,2],[14,2,2],[15,0,2],[75,0,24],[76,1,24],[99,24,24],[100,0,0],[101,0,0]]) {
    assert.equal(lightMarks(count).filled, filled)
    assert.equal(lightMarks(count).slots, slots)
  }
  for (const invalid of [-1, NaN, Infinity, 1.5]) assert.equal(lightMarks(invalid).filled, 0)
  assert.deepEqual(Object.keys(starStories).sort(), starStages.map(stage => stage.id).sort())
  assert.equal(starStages.length, 20)
})
test('tray display settings require fresh quantity; refund falls back without changing main-stage rights', () => {
  for (let index = 0; index < 4; index++) {
    const setting = starSettings[index + 1]
    assert.equal(chapterComplete(setting.minimum - 1, index), false)
    assert.equal(chapterComplete(setting.minimum, index), true)
    assert.equal(ownedStarSetting(setting.minimum - 1, setting.id).id, 'classic')
    assert.equal(ownedStarSetting(setting.minimum, setting.id).id, setting.id)
  }
  assert.equal(chapterComplete(100, .5), false)
  assert.equal(ownedStarSetting(Infinity, 'celestial').id, 'classic')
  assert.equal(ownedStarSetting(100, 'invented').id, 'classic')
})
test('favourites are account preferences with a three-form limit and cannot display unowned or forged forms', () => {
  assert.deepEqual(favouriteStars(5, ['celestial','amber','amber','emerald','peridot','rose-quartz']).map(stage => stage.id), ['amber','emerald','peridot'])
  assert.equal(favouriteStars(0, ['amber']).length, 0)
  assert.equal(favouriteStars(NaN, ['amber']).length, 0)
  const choice = parseStarPreferences('{"setting":"forged","favourites":["amber","amber","forged","nova","opal","polaris"],"shelf":true}')
  assert.equal(choice.setting, 'classic')
  assert.deepEqual(choice.favourites, ['amber','nova','opal'])
  assert.equal(choice.shelf, true)
})
test('free profile emblems come exclusively from actual earned or recognised records', () => {
  const record = { achievements: { 'first-finish': {progress:1,unlockedAt:'2026-12-14'}, 'three-games':{progress:3,recognizedAt:'2026-12-14'}, 'all-games':{progress:2} } }
  assert.equal(earnedProfileEmblems(record).length, 2)
  assert.equal(profileEmblem(record, 'first-finish')?.id, 'first-finish')
  assert.equal(profileEmblem(record, 'all-games'), null)
  assert.equal(profileEmblem(record, 'paid-star'), null)
  assert.equal(profileEmblem(null, 'first-finish'), null)
})
