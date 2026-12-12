import assert from 'node:assert/strict'
import test from 'node:test'
import { cloudSyncEnabledForRuntime } from './availability.ts'

test('public builds cannot activate deferred cloud sync through preview configuration', () => {
  for (const value of [undefined, false, true, 'true', 'test', '1']) assert.equal(cloudSyncEnabledForRuntime(false, value), false)
})

test('only the explicit development account harness can exercise cloud saves', () => {
  for (const value of [undefined, false, 'false', 'test', '1']) assert.equal(cloudSyncEnabledForRuntime(true, value), false)
  assert.equal(cloudSyncEnabledForRuntime(true, true), true)
  assert.equal(cloudSyncEnabledForRuntime(true, 'true'), true)
})
