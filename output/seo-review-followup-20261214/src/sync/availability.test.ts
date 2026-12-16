import assert from 'node:assert/strict'
import test from 'node:test'
import { cloudSyncEnabledForRuntime } from './availability.ts'

test('public builds cannot activate cloud sync through preview configuration', () => {
  for (const value of [undefined, false, true, 'true', 'test', '1']) assert.equal(cloudSyncEnabledForRuntime(false, value), false)
})

test('public activation requires the exact approved release flag', () => {
  for (const value of [undefined, false, true, 'false', 'test', '1', 'TRUE']) assert.equal(cloudSyncEnabledForRuntime(false, true, value), false)
  assert.equal(cloudSyncEnabledForRuntime(false, undefined, 'true'), true)
})

test('only the explicit development account harness can exercise cloud saves', () => {
  for (const value of [undefined, false, 'false', 'test', '1']) assert.equal(cloudSyncEnabledForRuntime(true, value), false)
  assert.equal(cloudSyncEnabledForRuntime(true, true), true)
  assert.equal(cloudSyncEnabledForRuntime(true, 'true'), true)
})
