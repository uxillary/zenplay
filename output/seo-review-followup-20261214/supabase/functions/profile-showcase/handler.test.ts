import assert from 'node:assert/strict'
import test from 'node:test'
import { createShowcaseHandler, type ShowcaseRecord } from './handler.ts'
import { showcaseConsentVersion } from '../../../src/profile/collection.ts'

const slug = '0123456789abcdef01234567'
const settings = { displayName: 'Quiet Player', showStars: true, showCollections: true, wornStar: 'emerald' }
const fixture = () => {
  let row: ShowcaseRecord | null = null
  let count = 5, products = ['collection-english-garden', 'profile-meadow'], caller: string | null = 'owner'
  const calls: string[] = []
  const deps = {
    enabled: true,
    authenticate: async () => caller,
    own: async (account: string) => row?.accountId === account ? row : null,
    read: async () => row,
    save: async (account: string, value: typeof settings) => { calls.push(account); row = { ...value, slug, accountId: account, published: true, suspended: row?.suspended ?? false }; return row },
    unpublish: async (account: string) => { calls.push(account); if (row?.accountId === account) row = { ...row, published: false } },
    liveInventory: async (account: string) => { calls.push(account); return { starCount: count, productIds: products } },
  }
  const request = (body: object, origin = 'https://playadfree.games') => new Request('https://example.test/profile-showcase', { method: 'POST', headers: { Origin: origin }, body: JSON.stringify(body) })
  return { deps, request, calls, setCaller: (value: string | null) => { caller = value }, refund: () => { count = 1; products = [] }, suspend: () => { if (row) row.suspended = true } }
}
test('public showcases are off by default and publishing requires authentication plus explicit current consent', async () => {
  const f = fixture(), handler = createShowcaseHandler(f.deps)
  assert.equal((await createShowcaseHandler({ ...f.deps, enabled: false })(f.request({ action: 'read', slug }))).status, 503)
  f.setCaller(null)
  assert.equal((await handler(f.request({ action: 'publish', settings, consentVersion: showcaseConsentVersion }))).status, 401)
  f.setCaller('owner')
  assert.equal((await handler(f.request({ action: 'publish', settings }))).status, 400)
  assert.deepEqual(f.calls, [])
  assert.equal((await handler(f.request({ action: 'publish', settings, consentVersion: showcaseConsentVersion }))).status, 200)
})
test('visitor reads expose only selected display content and recheck live ownership after a refund', async () => {
  const f = fixture(), handler = createShowcaseHandler(f.deps)
  await handler(f.request({ action: 'publish', settings, consentVersion: showcaseConsentVersion }))
  f.setCaller(null)
  const response = await handler(f.request({ action: 'read', slug }))
  assert.equal(response.headers.get('Cache-Control'), 'no-store')
  assert.equal(response.headers.get('X-Robots-Tag'), 'noindex, nofollow')
  assert.deepEqual(await response.json(), { showcase: { slug, displayName: 'Quiet Player', starForm: 'emerald', collectionIds: ['collection-english-garden', 'profile-meadow'] } })
  f.refund()
  assert.deepEqual(await (await handler(f.request({ action: 'read', slug }))).json(), { showcase: { slug, displayName: 'Quiet Player', starForm: 'amber', collectionIds: [] } })
})
test('account identity, purchase ownership and arbitrary profile fields cannot be injected', async () => {
  const f = fixture(), handler = createShowcaseHandler(f.deps)
  for (const body of [
    { action: 'publish', settings, consentVersion: showcaseConsentVersion, accountId: 'other' },
    { action: 'publish', settings: { ...settings, starCount: 999 }, consentVersion: showcaseConsentVersion },
    { action: 'publish', settings: { ...settings, displayName: '<script>bad</script>' }, consentVersion: showcaseConsentVersion },
    { action: 'publish', settings: { ...settings, showStars: 'yes' }, consentVersion: showcaseConsentVersion },
  ]) assert.equal((await handler(f.request(body))).status, 400)
  assert.deepEqual(f.calls, [])
})
test('private, unpublished and suspended collections are unavailable to visitors; other accounts cannot unpublish', async () => {
  const f = fixture(), handler = createShowcaseHandler(f.deps)
  assert.equal((await handler(f.request({ action: 'read', slug }))).status, 404)
  await handler(f.request({ action: 'publish', settings, consentVersion: showcaseConsentVersion }))
  f.setCaller('other'); await handler(f.request({ action: 'unpublish' }))
  assert.equal((await handler(f.request({ action: 'read', slug }))).status, 200)
  f.setCaller('owner'); await handler(f.request({ action: 'unpublish' }))
  assert.equal((await handler(f.request({ action: 'read', slug }))).status, 404)
  await handler(f.request({ action: 'publish', settings, consentVersion: showcaseConsentVersion }))
  f.suspend()
  assert.equal((await handler(f.request({ action: 'read', slug }))).status, 404)
})
test('both visibility selectors off publish no purchases and request origins fail closed', async () => {
  const f = fixture(), handler = createShowcaseHandler(f.deps)
  await handler(f.request({ action: 'publish', settings: { ...settings, showStars: false, showCollections: false }, consentVersion: showcaseConsentVersion }))
  const body = await (await handler(f.request({ action: 'read', slug }))).json()
  assert.equal(body.showcase.starForm, null); assert.deepEqual(body.showcase.collectionIds, [])
  assert.equal((await handler(f.request({ action: 'read', slug }, 'https://untrusted.example'))).status, 403)
})
test('failed ownership reads never return stale public purchases', async () => {
  const f = fixture(), handler = createShowcaseHandler(f.deps)
  await handler(f.request({ action: 'publish', settings, consentVersion: showcaseConsentVersion }))
  const unavailable = createShowcaseHandler({ ...f.deps, liveInventory: async () => { throw Error('offline') } })
  const response = await unavailable(f.request({ action: 'read', slug }))
  assert.equal(response.status, 503)
  assert.equal('showcase' in await response.json(), false)
})
