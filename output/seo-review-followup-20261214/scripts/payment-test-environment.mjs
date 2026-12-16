// The owner subsequently chose the existing database and account. Sharing them
// requires explicit acknowledgement, dedicated test users and test-mode records.
export const productionSupabaseProject = 'lwdgvjyodnzmfcdrpsbl'
export const liveStripeAccount = 'acct_1UbiSV6tBu6ZlnOP'

export function assertPaymentTestTarget(target) {
  if (target?.purpose !== 'zenplay-payment-verification' || target?.ownerConfirmed !== true) throw Error('An owner-confirmed ZenPlay test target is required')
  if (!/^[a-z]{20}$/.test(target.supabaseProjectRef ?? '') || target.supabaseProjectRef === productionSupabaseProject && target.sharedDatabaseApproved !== true) throw Error('Production or invalid Supabase target rejected')
  if (!/^acct_[a-zA-Z0-9]+$/.test(target.stripeAccountId ?? '') || target.stripeAccountId === liveStripeAccount && target.existingStripeTestModeApproved !== true || target.stripeLivemode !== false) throw Error('Live or invalid Stripe target rejected')
  if (target.sharedDatabaseApproved && (!target.testAccountsRestricted || !target.paymentModeSeparated)) throw Error('Shared database test isolation is required')
  return target
}

export function assertTestStripeKey(value) {
  if (typeof value !== 'string' || !/^(rk|sk)_test_[A-Za-z0-9_]+$/.test(value)) throw Error('Only a test-mode Stripe key is permitted')
}

export function assertUniqueMigrationVersions(files) {
  const versions = files.filter(file => file.endsWith('.sql')).map(file => file.split('_')[0])
  if (new Set(versions).size !== versions.length) throw Error('Duplicate migration versions rejected')
}
