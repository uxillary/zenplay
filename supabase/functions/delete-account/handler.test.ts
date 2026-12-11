import assert from 'node:assert/strict'
import test from 'node:test'
import { createDeleteAccountHandler, UnauthenticatedRequestError } from './handler.ts'
test('deletion uses verified caller only and rejects supplied identities and expired auth', async () => {
  let deletions = 0
  const handler = createDeleteAccountHandler(async () => ({ userId: 'A', async deleteOwnAccount() { deletions++ } }))
  assert.equal((await handler(new Request('http://local', { method: 'POST' }))).status, 200)
  assert.equal(deletions, 1)
  assert.equal((await handler(new Request('http://local', { method: 'POST', body: JSON.stringify({ userId: 'B' }) }))).status, 400)
  const expired = createDeleteAccountHandler(async () => { throw new UnauthenticatedRequestError() })
  assert.equal((await expired(new Request('http://local', { method: 'POST' }))).status, 401)
  assert.equal(deletions, 1)
})
