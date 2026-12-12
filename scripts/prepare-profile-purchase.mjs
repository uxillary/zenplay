// Existing shared services, disposable allowlist and TEST Stripe identity only.
// No migrations, live credentials, public deployment or paid services.
import assert from 'node:assert/strict'
import { writeFile, mkdir } from 'node:fs/promises'
import { profileFrameOffer as offer } from '../supabase/functions/_shared/supportOffers.ts'
import { assertStripeTestIdentity, stripeTest, projectKeys, adminClient, setServerSecrets, supabase, target } from './hosted-payment-tools.mjs'
assertStripeTestIdentity()
const admin=adminClient(projectKeys())
const {data:existing,error}=await admin.from('commerce_offers').select('*').eq('id',offer.id).maybeSingle()
assert.equal(error,null)
if(existing) {
  assert.equal(existing.product_id,offer.productId);assert.equal(existing.amount_minor,offer.amountMinor);assert.equal(existing.currency,'GBP');assert.equal(existing.kind,'cosmetic');assert.equal(existing.qualified,true)
} else {
  const {error}=await admin.from('commerce_offers').insert({id:offer.id,product_id:offer.productId,amount_minor:offer.amountMinor,currency:'GBP',kind:'cosmetic',qualified:true,
    rights_approval:'Original CSS border geometry authored for ZenPlay; no external artwork. Test-only pilot, 2026-12-12.',
    owner_approval:'Owner requested one end-to-end cosmetic profile purchase in test mode, 2026-12-12. No live qualification or live price approval.'})
  assert.equal(error,null)
}
let product=stripeTest(['products','list','--limit','100']).data.find(p=>p.metadata?.zenplay_test_product===offer.productId)
if(!product)product=stripeTest(['products','create','--name',`ZenPlay ${offer.name} (TEST ONLY)`,'-d',`metadata[zenplay_test_product]=${offer.productId}`,'--idempotency','zenplay-profile-meadow-test-v1','--confirm'])
assert.equal(product.livemode,false)
let price=stripeTest(['prices','list','--product',product.id,'--limit','100']).data.find(p=>p.active&&p.type==='one_time'&&p.currency==='gbp'&&p.unit_amount===offer.amountMinor)
if(!price)price=stripeTest(['prices','create','--product',product.id,'--currency','gbp','--unit-amount',String(offer.amountMinor),'--idempotency',`zenplay-${offer.id}-test-price-v1`,'--confirm'])
assert.equal(price.livemode,false)
await setServerSecrets({[offer.priceSecret]:price.id})
for(const name of ['create-support-checkout','read-commerce','stripe-support-webhook']) {
  supabase(['functions','deploy',name,'--project-ref',target.supabaseProjectRef,'--use-api',...(name==='stripe-support-webhook'?['--no-verify-jwt']:[])])
}
const report={at:new Date().toISOString(),offerId:offer.id,productId:offer.productId,stripeProductId:product.id,stripePriceId:price.id,amountMinor:offer.amountMinor,testOnly:true,liveCheckoutEnabled:false,newMigration: true,publicFrontendDeployed:false,paidServicesAdded:false,functionsUpdated:['create-support-checkout','read-commerce','stripe-support-webhook']}
await mkdir('planning/zenplay-2/evidence/profile-live-readiness-20261212',{recursive:true})
await writeFile('planning/zenplay-2/evidence/profile-live-readiness-20261212/hosted-setup.json',JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify(report))
