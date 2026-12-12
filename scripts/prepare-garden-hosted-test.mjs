// Inspect by default. Run --apply-approved only after the exact hosted test scope is approved.
import assert from 'node:assert/strict'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { gardenBundleOffer as offer } from '../supabase/functions/_shared/supportOffers.ts'
import { assertStripeTestIdentity, stripeTest, projectKeys, adminClient, setServerSecrets, supabase } from './hosted-payment-tools.mjs'
const apply = process.argv.includes('--apply-approved')
assert(process.argv.slice(2).every(arg => arg === '--apply-approved'))
assertStripeTestIdentity()
const output = 'planning/zenplay-2/evidence/english-garden-hosted-20261212/'
const admin = adminClient(projectKeys())
const { data: row, error } = await admin.from('commerce_offers').select('*').eq('id', offer.id).maybeSingle()
assert.equal(error, null)
if (row) { assert.equal(row.product_id, offer.productId); assert.equal(row.amount_minor, 400); assert.equal(row.currency, 'GBP'); assert.equal(row.kind, 'cosmetic'); assert.notEqual(row.live_qualified, true) }
let product = stripeTest(['products', 'list', '--limit', '100']).data.find(item => item.metadata?.zenplay_test_product === offer.productId)
if (product) assert.equal(product.livemode, false)
let price = product ? stripeTest(['prices', 'list', '--product', product.id, '--limit', '100']).data.find(item => item.active && item.type === 'one_time' && item.currency === 'gbp' && item.unit_amount === 400) : undefined
if (price) assert.equal(price.livemode, false)
const functionsUpdated = []
if (apply) {
  const applied = JSON.parse(await readFile(output + 'migration-applied.json', 'utf8'))
  assert.equal(applied.after.reservationInstalled, true); assert.equal(row?.qualified, true)
  if (!product) product = stripeTest(['products', 'create', '--name', 'ZenPlay English Garden collection (TEST ONLY)', '-d', `metadata[zenplay_test_product]=${offer.productId}`, '--idempotency', 'zenplay-garden-test-product-v1', '--confirm'])
  assert.equal(product.livemode, false)
  if (!price) price = stripeTest(['prices', 'create', '--product', product.id, '--currency', 'gbp', '--unit-amount', '400', '--idempotency', 'zenplay-garden-gbp4-test-price-v1', '--confirm'])
  assert.equal(price.livemode, false); assert.equal(price.currency, 'gbp'); assert.equal(price.unit_amount, 400)
  // Install the compatible code while the new product switch is explicitly OFF.
  await setServerSecrets({ ZENPLAY_GARDEN_TEST_ENABLED: 'false', [offer.priceSecret]: price.id })
  for (const name of ['create-support-checkout', 'stripe-support-webhook']) {
    supabase(['functions', 'deploy', name, '--project-ref', 'lwdgvjyodnzmfcdrpsbl', '--use-api', ...(name === 'stripe-support-webhook' ? ['--no-verify-jwt'] : [])])
    functionsUpdated.push(name)
  }
  await setServerSecrets({ ZENPLAY_GARDEN_TEST_ENABLED: 'true' })
}
const report = { at: new Date().toISOString(), mode: apply ? 'Approved hosted test configuration' : 'Read-only catalogue/provider inspection', applied: apply, offerId: offer.id, amountMinor: 400, databaseOfferPresent: !!row, databaseTestQualified: row?.qualified ?? false, stripeProductId: product?.id ?? null, stripePriceId: price?.id ?? null, functionsUpdated, newTestFlagEnabled: apply ? true : 'not-read; unchanged', liveCheckoutEnabled: false, publicFrontendDeployed: false, paidServicesAdded: false }
await mkdir(output, { recursive: true }); await writeFile(output + (apply ? 'hosted-setup.json' : 'provider-preflight.json'), JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify(report))
