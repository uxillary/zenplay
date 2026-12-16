import test from 'node:test'
import assert from 'node:assert/strict'
import { isPaymentTestAccount } from './testAccounts.ts'
test('shared-project verification stays closed to ordinary accounts and live mode', () => {
  assert.equal(isPaymentTestAccount('test-user', 'test', ' test-user, second-user '), true)
  assert.equal(isPaymentTestAccount('ordinary-player', 'test', 'test-user'), false)
  assert.equal(isPaymentTestAccount('test-user', 'live', 'test-user'), false)
  assert.equal(isPaymentTestAccount('test-user', 'test', undefined), false)
  assert.equal(isPaymentTestAccount(undefined, 'test', 'test-user'), false)
})
