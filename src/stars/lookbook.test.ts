import test from 'node:test'
import assert from 'node:assert/strict'
import { createSavedLook, galleryForms, lookAvailable, lookName, parseSavedLooks } from './lookbook.ts'
import { defaultStarPreferences, parseStarPreferences } from './collection.ts'

test('saved jewel looks have three stable slots and never grant a locked form or setting', () => {
  const quiet = createSavedLook(0, 'look-1', 'Quiet corner', { stage:null,setting:'classic',accent:false })!
  assert.equal(quiet.stage, null)
  assert.equal(lookAvailable(0, quiet), true)
  const jewel = createSavedLook(15, 'look-2', 'Violet evening', {stage:'amethyst',setting:'velvet',accent:true})!
  assert.equal(lookAvailable(15,jewel), true)
  assert.equal(lookAvailable(14,jewel), false)
  assert.equal(lookAvailable(NaN,jewel), false)
  assert.equal(createSavedLook(14,'look-2','Locked',{stage:'amethyst',setting:'classic',accent:true}),null)
  assert.equal(createSavedLook(15,'look-2','Locked',{stage:'amber',setting:'celestial',accent:true}),null)
  assert.equal(createSavedLook(100,'look-4','Extra',{stage:'amber',setting:'classic',accent:true}),null)
  assert.equal(lookAvailable(100,{stage:'forged',setting:'classic',accent:true}),false)
})
test('saved preferences migrate safely, remove malformed duplicates and preserve unavailable memories honestly', () => {
  const saved = {id:'look-1',name:'  My\nquiet   corner  ',stage:'celestial',setting:'celestial',accent:true}
  assert.equal(lookName(saved.name),'My quiet corner')
  const parsed = parseSavedLooks([saved,saved,{...saved,id:'look-2',stage:'forged'},{...saved,id:'look-3',setting:'forged'}])
  assert.equal(parsed.length,1)
  assert.equal(lookAvailable(0,parsed[0]),false)
  assert.equal(parseSavedLooks(null).length,0)
  assert.equal(parseStarPreferences('{}').looks.length,0)
  assert.deepEqual(parseStarPreferences('null'),defaultStarPreferences)
  assert.equal(parseStarPreferences(JSON.stringify({looks:[saved]})).looks[0].stage,'celestial')
  assert.equal(Array.from(lookName('🌟'.repeat(40))).length,24)
})
test('chapter, unlocked and favourite filters preserve real five-form chapter totals and ownership', () => {
  assert.equal(galleryForms(5,null,'all',[]).length,20)
  assert.equal(galleryForms(5,0,'all',[]).length,5)
  assert.equal(galleryForms(5,null,'unlocked',[]).length,5)
  assert.equal(galleryForms(5,3,'unlocked',[]).length,0)
  assert.deepEqual(galleryForms(5,null,'favourites',['amber','celestial']).map(stage=>stage.id),['amber'])
  assert.equal(galleryForms(NaN,null,'unlocked',[]).length,0)
  assert.equal(galleryForms(0,null,'favourites',['celestial']).length,0)
})
