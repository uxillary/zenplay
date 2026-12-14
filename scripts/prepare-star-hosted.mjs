// Existing test-only Stripe CLI identity. Requires the separately approved schema.
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile,cp,readdir} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import {profileStarOffer as offer} from '../supabase/functions/_shared/profileStars.ts'
import {assertStripeTestIdentity,stripeTest,projectKeys,adminClient,setServerSecrets,supabase,target,privateDirectory} from './hosted-payment-tools.mjs'
assert.deepEqual(process.argv.slice(2),['--apply-approved'])
assertStripeTestIdentity()
const output='planning/zenplay-2/evidence/profile-stars-hosted-20261214/'
const applied=JSON.parse(await readFile(output+'migration-applied.json','utf8'))
assert.equal(applied.after.reservationInstalled,true)
assert.equal(applied.sha256,createHash('sha256').update(await readFile('supabase/migrations/20261214090000_profile_star_quantity.sql','utf8')).digest('hex'))
const admin=adminClient(projectKeys())
const {data:global,error}=await admin.from('commerce_live_control').select('checkout_enabled,policies_ready,contract_delivery_ready').single()
assert.equal(error,null);assert.deepEqual(global,{checkout_enabled:false,policies_ready:false,contract_delivery_ready:false})
const {data:row,error:offerError}=await admin.from('commerce_offers').select('*').eq('id',offer.id).single()
assert.equal(offerError,null);assert.equal(row.qualified,true);assert.equal(row.live_qualified,false)
let product=stripeTest(['products','list','--limit','100']).data.find(p=>p.metadata?.zenplay_test_product===offer.productId)
if(!product)product=stripeTest(['products','create','--name','ZenPlay profile star (TEST ONLY)','-d','metadata[zenplay_test_product]=profile-stars','--idempotency','zenplay-profile-stars-test-v1','--confirm'])
assert.equal(product.livemode,false)
let price=stripeTest(['prices','list','--product',product.id,'--limit','100']).data.find(p=>p.active&&p.type==='one_time'&&p.currency==='gbp'&&p.unit_amount===200)
if(!price)price=stripeTest(['prices','create','--product',product.id,'--currency','gbp','--unit-amount','200','--idempotency','zenplay-profile-star-gbp2-test-v1','--confirm'])
assert.equal(price.livemode,false);assert.equal(price.unit_amount,200)
await setServerSecrets({ZENPLAY_LIVE_CHECKOUT_ENABLED:'false',ZENPLAY_STAR_LIVE_ENABLED:'false',ZENPLAY_STAR_TEST_ENABLED:'false',[offer.priceSecret]:price.id})
const functions=['create-support-checkout','read-commerce','stripe-support-webhook','create-profile-checkout','read-profile-commerce','stripe-profile-live-webhook']
const root=resolve(privateDirectory,'star-deploy-20261214')
await mkdir(join(root,'supabase','functions'),{recursive:true})
await writeFile(join(root,'supabase','config.toml'),'project_id = "zenplay-star-test"\n')
for(const name of [...functions,'_shared'])await cp(join('supabase','functions',name),join(root,'supabase','functions',name),{recursive:true,force:true})
const sourceHashes={}
const scan=async dir=>{for(const entry of await readdir(dir,{withFileTypes:true})){const path=join(dir,entry.name);if(entry.isDirectory())await scan(path);else sourceHashes[path.slice(root.length+1).replaceAll('\\','/')]=createHash('sha256').update(await readFile(path)).digest('hex')}}
await scan(join(root,'supabase','functions'))
for(const name of functions)supabase(['functions','deploy',name,'--project-ref',target.supabaseProjectRef,'--workdir',root,'--use-api',...(name.includes('webhook')?['--no-verify-jwt']:[])])
const {data:control,error:controlError}=await admin.from('profile_star_control').update({test_checkout_enabled:true}).eq('singleton',true).select('test_checkout_enabled,live_checkout_enabled').single()
assert.equal(controlError,null);assert.equal(control.live_checkout_enabled,false)
await setServerSecrets({ZENPLAY_STAR_TEST_ENABLED:'true'})
const report={at:new Date().toISOString(),stripeProductId:product.id,stripePriceId:price.id,amountMinor:200,currency:'gbp',testOnly:true,functionsUpdated:functions,sourceHashes,testCheckoutEnabled:true,liveCheckoutEnabled:false,starLiveEnabled:false,liveQualified:false,publicFrontendDeployed:false,paidServicesAdded:false}
await writeFile(output+'hosted-setup.json',JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify({...report,sourceHashes:'recorded in evidence'}))
