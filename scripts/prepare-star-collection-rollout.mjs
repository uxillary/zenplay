// Local snapshot by default; --hosted-preflight adds reads only. Never deploys.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { collectionMigration, collectionRolloutSQL } from './star-collection-rollout-sql.mjs'
const args=process.argv.slice(2)
assert(args.length===0 || (args.length===1 && args[0]==='--hosted-preflight'),'Only local preparation or read-only preflight is supported')
const output=resolve('planning/zenplay-2/evidence/star-sales-preparation-20261214')
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
await mkdir(output,{recursive:true})
const migration=await readFile('supabase/migrations/'+collectionMigration,'utf8')
const proof=JSON.parse(await readFile(join(output,'database.json'),'utf8'))
assert.equal(proof.migrationSha256,sha(migration),'Run the exact guarded migration in the local database first')
assert.equal(proof.rolloutGuardSha256,sha(await readFile('scripts/star-collection-rollout-sql.mjs')))
assert.equal(proof.productionWritten,false);assert(proof.checks.length>=6)
const functions=['create-support-checkout','read-commerce','stripe-support-webhook','create-profile-checkout','read-profile-commerce','stripe-profile-live-webhook']
const snapshot=resolve('node_modules/.tmp/star-collection-rollout-'+crypto.randomUUID())
await mkdir(join(snapshot,'supabase/functions'),{recursive:true})
await writeFile(join(snapshot,'supabase/config.toml'),'project_id = "zenplay-star-collection"\n')
for(const name of [...functions,'_shared'])await cp(join('supabase/functions',name),join(snapshot,'supabase/functions',name),{recursive:true})
await mkdir(join(snapshot,'supabase/migrations'),{recursive:true})
await writeFile(join(snapshot,'supabase/migrations',collectionMigration),migration)
await writeFile(join(snapshot,'apply-collection.sql'),collectionRolloutSQL(migration,{registerMigration:true}))
const sourceSha256={}
const scan=async directory=>{for(const entry of (await readdir(directory,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){const path=join(directory,entry.name);if(entry.isDirectory())await scan(path);else sourceSha256[relative(snapshot,path).replaceAll('\\','/')]=sha(await readFile(path))}}
await scan(snapshot)
const report={at:new Date().toISOString(),snapshot,migration:collectionMigration,migrationSha256:sha(migration),snapshotSha256:sha(JSON.stringify(sourceSha256)),functions,sourceSha256,localDatabaseProof:'database.json',hostedChanges:false,publicFrontendDeployed:false,liveCheckoutEnabled:false,paidServicesAdded:false}
if(args.length){
 const {adminClient,projectKeys,target}=await import('./hosted-payment-tools.mjs')
 assert.equal(target.supabaseProjectRef,'lwdgvjyodnzmfcdrpsbl')
 const admin=adminClient(projectKeys())
 const one=async(table,columns)=>{const r=await admin.from(table).select(columns).single();assert.equal(r.error,null,'Hosted control read failed');return r.data}
 const count=async(table,filter)=>{let q=admin.from(table).select('*',{head:true,count:'exact'});if(filter)q=filter(q);const r=await q;assert.equal(r.error,null,'Hosted inventory read failed');return r.count}
 const global=await one('commerce_live_control','checkout_enabled,policies_ready,contract_delivery_ready')
 const stars=await one('profile_star_control','test_checkout_enabled,live_checkout_enabled,test_terms_version,live_terms_version')
 assert.deepEqual(global,{checkout_enabled:false,policies_ready:false,contract_delivery_ready:false})
 assert.equal(stars.test_checkout_enabled,false);assert.equal(stars.live_checkout_enabled,false)
 const livePayments=await count('support_payments',q=>q.eq('provider_livemode',true))
 const qualified=await count('commerce_offers',q=>q.eq('live_qualified',true))
 assert.equal(livePayments,0);assert.equal(qualified,0)
 report.hosted={project:target.supabaseProjectRef,global,stars,livePayments,liveQualifiedOffers:qualified,
 payments:await count('support_payments'),events:await count('support_payment_events'),
 unfinishedStarOrders:await count('support_payments',q=>q.eq('offer_id','profile_star_2_gbp').in('status',['initiated','failed'])),
 confirmations:await count('profile_star_purchase_confirmations'),readOnly:true}
}
await writeFile(join(output,'rollout-candidate.json'),JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify({...report,sourceSha256:'Recorded in rollout-candidate.json'},null,2))
