// Read-only launch inventory. No deploy, mutation, session creation or live charge.
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {productionProject} from './profile-policy-release-tools.mjs'
import {projectKeys,adminClient,supabase,target} from './hosted-payment-tools.mjs'
import {liveStarTermsVersion,liveStarPurchaseTerms} from '../supabase/functions/_shared/profileStarTerms.ts'
const output=process.env.ZENPLAY_ACTIVATION_EVIDENCE??'planning/zenplay-2/evidence/star-activation-preparation-20261214'
await mkdir(output,{recursive:true})
const sha=b=>createHash('sha256').update(b).digest('hex')
assert.equal(target.supabaseProjectRef,'lwdgvjyodnzmfcdrpsbl')
const project=await productionProject(),vars=project.deployment_configs.production.env_vars
assert.equal(vars.VITE_PROFILE_REVIEW_ONLY?.value,'true');assert.equal(vars.VITE_PROFILE_STARS_MODE?.value,'live');assert.equal(vars.VITE_ACCOUNT_SYNC_ENABLED?.value,'true')
assert(!project.deployment_configs.production.web_analytics_tag&&!project.deployment_configs.production.web_analytics_token)
let recoveryPath,recovery
for(const name of await readdir('scripts/backup/recovery')){if(!name.endsWith('.json'))continue;const path='scripts/backup/recovery/'+name,r=JSON.parse(await readFile(path,'utf8'));if(r.deploymentId===project.canonical_deployment.id){assert(!recovery);recovery=r;recoveryPath=path}}
assert(recovery,'Need exact current deployed source')
assert.equal(recovery.files['supabase/functions/_shared/profileStarTerms.ts'].sha256,sha(await readFile('supabase/functions/_shared/profileStarTerms.ts')))
const keys=projectKeys(),admin=adminClient(keys)
const one=async(table,columns)=>{const r=await admin.from(table).select(columns).single();assert.equal(r.error,null,'Control read failed');return r.data}
const count=async(table,filter)=>{let q=admin.from(table).select('*',{head:true,count:'exact'});if(filter)q=filter(q);const r=await q;assert.equal(r.error,null);return r.count}
const global=await one('commerce_live_control','checkout_enabled,policies_ready,contract_delivery_ready')
assert.deepEqual(global,{checkout_enabled:false,policies_ready:false,contract_delivery_ready:false})
const star=await one('profile_star_control','test_checkout_enabled,live_checkout_enabled,test_terms_version,live_terms_version,live_terms_text')
assert.equal(star.test_checkout_enabled,false);assert.equal(star.live_checkout_enabled,false);assert.equal(star.live_terms_version,liveStarTermsVersion);assert.equal(star.live_terms_text,liveStarPurchaseTerms)
const offerResult=await admin.from('commerce_offers').select('id,product_id,amount_minor,currency,kind,qualified,live_qualified,live_terms_version');assert.equal(offerResult.error,null)
assert(!offerResult.data.some(row=>row.live_qualified))
const offer=offerResult.data.find(row=>row.id==='profile_star_2_gbp');assert(offer);assert.equal(offer.amount_minor,200);assert.equal(offer.currency,'GBP');assert.equal(offer.live_terms_version,liveStarTermsVersion)
const livePayments=await count('support_payments',q=>q.eq('provider_livemode',true));assert.equal(livePayments,0)
const names=JSON.parse(supabase(['secrets','list','--project-ref',target.supabaseProjectRef,'--output','json']))
// This CLI serializes the displayed DIGEST as `value`; never expose its bytes.
const match=(name,value)=>{const row=names.find(row=>row.name===name),digest=row?.digest??row?.value;assert(typeof digest==='string'&&/^[a-f0-9]{64}$/i.test(digest),'Expected hash-only secret inventory');return digest.toLowerCase()===sha(value)}
const environmentOff={global:match('ZENPLAY_LIVE_CHECKOUT_ENABLED','false'),stars:match('ZENPLAY_STAR_LIVE_ENABLED','false'),testStars:match('ZENPLAY_STAR_TEST_ENABLED','false')}
assert(Object.values(environmentOff).every(Boolean),'Expected every payment switch digest to match false')
const required=['STRIPE_LIVE_SECRET_KEY','STRIPE_LIVE_WEBHOOK_SIGNING_SECRET','STRIPE_LIVE_PRICE_PROFILE_STAR_2_GBP','STRIPE_LIVE_CHECKOUT_SUCCESS_URL','STRIPE_LIVE_CHECKOUT_CANCEL_URL']
const secretPresence=Object.fromEntries(required.map(name=>[name,names.some(row=>row.name===name)]));assert(Object.values(secretPresence).every(Boolean))
const mapping={price:match('STRIPE_LIVE_PRICE_PROFILE_STAR_2_GBP','price_1UmRRd6tBu6ZlnOPymrp3acX'),success:match('STRIPE_LIVE_CHECKOUT_SUCCESS_URL','https://playadfree.games/profile/?checkout=success&session_id={CHECKOUT_SESSION_ID}'),cancel:match('STRIPE_LIVE_CHECKOUT_CANCEL_URL','https://playadfree.games/profile/?checkout=cancelled')}
assert(Object.values(mapping).every(Boolean),'Expected staged Price and public return mappings')
const slugs=['create-profile-checkout','read-profile-commerce','stripe-profile-live-webhook']
const allFunctions=JSON.parse(supabase(['functions','list','--project-ref',target.supabaseProjectRef,'--output','json']))
const functions=allFunctions.filter(row=>slugs.includes(row.slug)).map(row=>({slug:row.slug,status:row.status,version:row.version,updatedAt:row.updated_at,verifyJwt:row.verify_jwt}))
assert.equal(functions.length,3);assert(functions.every(row=>row.status==='ACTIVE'))
const confirmations=await count('profile_star_purchase_confirmations'),unfinishedStars=await count('support_payments',q=>q.eq('offer_id','profile_star_2_gbp').in('status',['initiated','failed']))
assert.equal(unfinishedStars,0)
const disabled=await fetch('https://lwdgvjyodnzmfcdrpsbl.supabase.co/functions/v1/create-profile-checkout',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://playadfree.games',Authorization:'Bearer '+keys.serviceKey,apikey:keys.publicKey},body:'{}',signal:AbortSignal.timeout(15000)})
assert.equal(disabled.status,503);assert.equal((await disabled.json()).error,'Live checkout is disabled.')
const invalidHook=await fetch('https://lwdgvjyodnzmfcdrpsbl.supabase.co/functions/v1/stripe-profile-live-webhook',{method:'POST',headers:{'Content-Type':'application/json','Stripe-Signature':'t=0,v1=invalid'},body:'{}',signal:AbortSignal.timeout(15000)});assert.equal(invalidHook.status,400)
const backup=JSON.parse(await readFile(join(process.env.LOCALAPPDATA,'ZenPlayBackup/last-run.json'),'utf8'))
const credential=JSON.parse(await readFile('planning/zenplay-2/evidence/live-credential-20261214/credential.json','utf8'))
const report={at:new Date().toISOString(),project:target.supabaseProjectRef,deploymentId:project.canonical_deployment.id,recoveryPath,baseCommit:recovery.baseGitCommit,browserFlags:{stars:vars.VITE_PROFILE_STARS_MODE.value,reviewOnly:vars.VITE_PROFILE_REVIEW_ONLY.value,sync:vars.VITE_ACCOUNT_SYNC_ENABLED.value,showcases:vars.VITE_PUBLIC_SHOWCASES_ENABLED?.value??null},analyticsDisabled:true,global,starControls:{testCheckoutEnabled:star.test_checkout_enabled,liveCheckoutEnabled:star.live_checkout_enabled,termsVersion:star.live_terms_version,termsSha256:sha(star.live_terms_text)},starOffer:offer,otherLiveQualifiedOffers:0,environmentOff,secretPresence,serverMappingDigestMatches:mapping,functions,livePayments,payments:await count('support_payments'),events:await count('support_payment_events'),confirmations,unfinishedStars,disabledCheckoutStatus:disabled.status,invalidWebhookStatus:invalidHook.status,credentialEvidence:{at:credential.at,restrictedLiveKeyVerified:credential.restrictedLiveKey,temporaryProbeRemoved:credential.temporaryProbeRemoved,reusedAcceptedEvidence:true,noNewProbeDeployed:true},backup:{at:backup.at,status:backup.status,externalVerified:backup.external?.status==='verified',backup:backup.backup,refreshRequiredAtActivation:true},providerWrites:0,hostedMutations:0,checkoutSessionsCreated:0}
await writeFile(output+'/preflight.json',JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify(report))
