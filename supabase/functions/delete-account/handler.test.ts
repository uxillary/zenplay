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
test('a genuinely empty streamed POST can delete its verified caller', async () => {
  let deletions = 0
  const handler = createDeleteAccountHandler(async () => ({ userId: 'A', async deleteOwnAccount() { deletions++ } }))
  const body = new ReadableStream<Uint8Array>({ start(controller) { controller.close() } })
  const request = new Request('http://local', { method: 'POST', body, duplex: 'half' } as RequestInit & { duplex: 'half' })
  assert.notEqual(request.body, null)
  assert.equal((await handler(request)).status, 200)
  assert.equal(deletions, 1)
})
test('an empty first chunk cannot hide a supplied target identity', async () => {
  let authenticated = false
  const handler = createDeleteAccountHandler(async () => { authenticated = true; return { userId: 'A', async deleteOwnAccount() {} } })
  const body = new ReadableStream<Uint8Array>({ start(controller) {
    controller.enqueue(new Uint8Array())
    controller.enqueue(new TextEncoder().encode('{"userId":"B"}'))
    controller.close()
  } })
  const request = new Request('http://local', { method: 'POST', body, duplex: 'half' } as RequestInit & { duplex: 'half' })
  assert.equal((await handler(request)).status, 400)
  assert.equal(authenticated, false)
})
