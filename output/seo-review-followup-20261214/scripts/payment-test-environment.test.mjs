import test from 'node:test'
import assert from 'node:assert/strict'
import { readdir } from 'node:fs/promises'
import { assertPaymentTestTarget, assertTestStripeKey, assertUniqueMigrationVersions, productionSupabaseProject, liveStripeAccount } from './payment-test-environment.mjs'
const fixture = { purpose: 'zenplay-payment-verification', ownerConfirmed: true, supabaseProjectRef: 'aaaaaaaaaaaaaaaaaaaa', stripeAccountId: 'acct_testfixture', stripeLivemode: false }

test('test authorization cannot select the observed production database or live Stripe account', () => {
  assert.throws(() => assertPaymentTestTarget({ ...fixture, supabaseProjectRef: productionSupabaseProject }), /Supabase target rejected/)
  assert.throws(() => assertPaymentTestTarget({ ...fixture, stripeAccountId: liveStripeAccount }), /Stripe target rejected/)
  assert.throws(() => assertPaymentTestTarget({ ...fixture, stripeLivemode: true }), /Stripe target rejected/)
  assert.throws(() => assertPaymentTestTarget({ ...fixture, ownerConfirmed: false }), /owner-confirmed/)
  assert.equal(assertPaymentTestTarget(fixture), fixture)
})
test('live keys and ambiguous migration history fail before remote operations', async () => {
  assert.throws(() => assertTestStripeKey('rk_live_fixture'), /test-mode/)
  assert.throws(() => assertTestStripeKey(undefined), /test-mode/)
  assert.doesNotThrow(() => assertTestStripeKey('rk_test_fixture'))
  assert.throws(() => assertUniqueMigrationVersions(['20261211090000_a.sql', '20261211090000_b.sql']), /Duplicate/)
  assertUniqueMigrationVersions(await readdir(new URL('../supabase/migrations/', import.meta.url)))
})
test('the owner-selected existing services require mode separation and restricted test users', () => {
  const shared = { ...fixture, supabaseProjectRef: productionSupabaseProject, stripeAccountId: liveStripeAccount, sharedDatabaseApproved: true, existingStripeTestModeApproved: true, testAccountsRestricted: true, paymentModeSeparated: true }
  assert.equal(assertPaymentTestTarget(shared), shared)
  assert.throws(() => assertPaymentTestTarget({ ...shared, stripeLivemode: true }), /Stripe target rejected/)
  assert.throws(() => assertPaymentTestTarget({ ...shared, testAccountsRestricted: false }), /test isolation/)
})
