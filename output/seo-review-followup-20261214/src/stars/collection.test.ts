import test from 'node:test'
import assert from 'node:assert/strict'
import { defaultStarPreferences, goalStar, parseStarPreferences, purchaseReveal, starChapters, starPreferenceKey, starProgress, wornStar } from './collection.ts'
import { validStarAmount, verifiedStarCount } from '../../supabase/functions/_shared/profileStars.ts'
import { legacyLiveStarPurchaseTerms, liveStarPurchaseTerms } from '../../supabase/functions/_shared/profileStarTerms.ts'

test('appearance preferences cannot grant locked forms and refunds fall back to an owned form', () => {
  assert.equal(wornStar(10, 'amber')?.id, 'amber')
  assert.equal(wornStar(9, 'nova')?.id, 'opal')
  assert.equal(wornStar(0, 'celestial'), null)
  for (const count of [1.5, Infinity, NaN, -1]) assert.equal(wornStar(count, 'amber'), null)
  assert.equal(wornStar(100, null)?.id, 'celestial')
  assert.equal(goalStar(10, 'emerald')?.id, 'moonstone')
  assert.equal(goalStar(10, 'polaris')?.minimum, 75)
  assert.equal(goalStar(100, 'polaris'), null)
  assert.notEqual(starPreferenceKey('a','live'), starPreferenceKey('a','test'))
  assert.notEqual(starPreferenceKey('a','live'), starPreferenceKey('b','live'))
  assert.deepEqual(parseStarPreferences('{"worn":"forged","goal":"polaris","accent":false}'), { ...defaultStarPreferences, worn: null, goal: 'polaris', accent: false })
  assert.deepEqual(parseStarPreferences('null'), defaultStarPreferences)
  assert.equal(starChapters.length, 4)
  assert.deepEqual(starProgress(76, goalStar(76, null)!), { gained: 76, total: 100 })
})
test('reveal requires a real increase and identifies new form versus intermediate progress', () => {
  assert.equal(purchaseReveal(10, 9, 1, 'p')?.unlocked, true)
  assert.equal(purchaseReveal(11, 10, 1, 'p')?.unlocked, false)
  assert.equal(purchaseReveal(9, 9, 1, 'p'), null)
  assert.equal(purchaseReveal(5, 0, 5, 'p')?.stage.id, 'emerald')
  assert.equal(purchaseReveal(0, -1, 1, 'p'), null)
})
test('pack projection requires snapshotted quantity, respects cumulative refunds and blocks disputes', () => {
  const p = { id: 'p', account_id: 'a', offer_id: 'profile_star_2_gbp', amount_minor: 1000, currency: 'GBP', status: 'paid', provider_livemode: false, star_quantity: 5 }
  assert.equal(validStarAmount(1000), false)
  assert.equal(validStarAmount(1000,5), true)
  for (const quantity of [0, 26, 1.5, NaN]) assert.equal(validStarAmount(quantity*200,quantity), false)
  assert.equal(verifiedStarCount([p,p], 'a'), 5)
  for (const [refunded_minor, expected] of [[1,4],[200,4],[201,3],[400,3],[1000,0]]) assert.equal(verifiedStarCount([{...p,status:'partially_refunded',refunded_minor}], 'a'), expected)
  assert.equal(verifiedStarCount([{...p,status:'disputed'}], 'a'), 0)
  assert.equal(verifiedStarCount([{...p,status:'dispute_lost'}], 'a'), 0)
  assert.equal(verifiedStarCount([p], 'b'), 0)
  assert.match(legacyLiveStarPurchaseTerms, /ONE decorative star.*GBP 2 total/)
  assert.match(liveStarPurchaseTerms, /Choose 1–25 decorative stars/)
})
