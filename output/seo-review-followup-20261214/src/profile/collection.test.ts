import assert from 'node:assert/strict'
import test from 'node:test'
import { publicCollection, unlockedForms, validateShowcaseSettings, validShowcaseSlug } from './collection.ts'
import { appPathForNavigation, resolveAppNavigation } from '../app/navigation.ts'
import { metadataForNavigation } from '../seo/publicContent.ts'

test('public projection only contains owned allowlisted items, without exact totals or private records', () => {
  assert.equal(unlockedForms(5).length, 5)
  const settings = { displayName: 'Player', showStars: true, showCollections: true, wornStar: 'celestial' }
  assert.deepEqual(publicCollection('slug', settings, 1, ['unknown', 'profile-meadow']), { slug: 'slug', displayName: 'Player', starForm: 'amber', collectionIds: ['profile-meadow'] })
  assert.equal(publicCollection('slug', settings, NaN, []).starForm, null)
  assert.equal(validateShowcaseSettings({ ...settings, email: 'private@example.test' }), null)
  assert.equal(validShowcaseSlug('owner-account-id'), false)
})
test('showcase URLs resolve separately from the private profile and stay noindex', () => {
  const slug = '0123456789abcdef01234567'
  const navigation = resolveAppNavigation('/profile/', null, new Set(), `?showcase=${slug}`)
  assert.equal(navigation.showcaseId, slug)
  assert.equal(appPathForNavigation(navigation), `/profile/?showcase=${slug}`)
  assert.equal(metadataForNavigation(navigation).noindex, true)
  assert.equal(metadataForNavigation(navigation).canonical, null)
  assert.equal(resolveAppNavigation('/profile/', null, new Set()).showcaseId, undefined)
})
