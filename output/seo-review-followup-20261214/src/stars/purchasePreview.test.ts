import test from 'node:test'
import assert from 'node:assert/strict'
import { readStarPreview, reorderFavourite, starPurchasePreview } from './purchasePreview.ts'

test('purchase previews disclose named forms, included settings and exact fine progression', () => {
  const first = starPurchasePreview(0, 1)!
  assert.deepEqual(first.forms.map(form => form.id), ['amber'])
  assert.equal(first.marksAdded, 0)
  const tray = starPurchasePreview(4, 1)!
  assert.deepEqual(tray.forms.map(form => form.id), ['emerald'])
  assert.deepEqual(tray.settings.map(setting => setting.id), ['honey'])
  const late = starPurchasePreview(76, 1)!
  assert.equal(late.after, 77)
  assert.equal(late.marksAdded, 1)
  assert.equal(late.forms.length, 0)
  assert.equal(late.settings.length, 0)
  const multiple = starPurchasePreview(0,25)!
  assert.equal(multiple.forms.length, 12)
  assert.deepEqual(multiple.settings.map(setting => setting.id), ['honey','velvet'])
})
test('count-only stars beyond Celestial are disclosed, with no fabricated cosmetic benefits', () => {
  const finish = starPurchasePreview(99,2)!
  assert.equal(finish.countOnly, 1)
  assert.deepEqual(finish.forms.map(form => form.id), ['celestial'])
  assert.deepEqual(finish.settings.map(setting => setting.id), ['celestial'])
  const beyond = starPurchasePreview(110,5)!
  assert.equal(beyond.countOnly,5)
  assert.equal(beyond.forms.length,0)
  assert.equal(beyond.settings.length,0)
  assert.equal(beyond.marksAdded,0)
  for (const [count, quantity] of [[NaN,1],[-1,1],[1.5,1],[0,0],[0,26],[0,1.5],[Number.MAX_SAFE_INTEGER,1]]) assert.equal(starPurchasePreview(count,quantity),null)
})
test('shelf navigation is a validated public preview, and reordering preserves only the supplied selection', () => {
  assert.equal(readStarPreview('?star_preview=opal'), 'opal')
  assert.equal(readStarPreview('?star_preview=celestial&starCount=999'), 'celestial')
  assert.equal(readStarPreview('?star_preview=%3Cscript%3E'), null)
  assert.equal(readStarPreview('?stars_checkout=success'), null)
  const ids = ['amber','opal','nova']
  assert.deepEqual(reorderFavourite(ids,'nova',-1), ['amber','nova','opal'])
  assert.deepEqual(reorderFavourite(ids,'amber',-1), ids)
  assert.deepEqual(reorderFavourite(ids,'celestial',-1), ids)
  assert.deepEqual(ids, ['amber','opal','nova'])
})
