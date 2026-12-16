import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createClient } from '@supabase/supabase-js'
import { projectKeys, adminClient } from './hosted-payment-tools.mjs'
import { database } from './account-sync-rollout-tools.mjs'
const keys=projectKeys(),admin=adminClient(keys),output='planning/zenplay-2/evidence/showcase-hosted-20261214'
await mkdir(output,{recursive:true})
const users=[],checks=[]
const call=async(body,token,origin='https://playadfree.games')=>fetch(keys.url+'/functions/v1/profile-showcase',{method:'POST',headers:{apikey:keys.publicKey,Origin:origin,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)})
const q=await database()
const counts=async()=>JSON.parse(q(`select json_build_object('support_payments',(select count(*) from public.support_payments),'support_payment_events',(select count(*) from public.support_payment_events),'private_profiles',(select count(*) from public.private_profiles),'player_continuity',(select count(*) from public.player_continuity));`))
const before=await counts()
try{
 for(let i=0;i<2;i++){
  const email='showcase-rollout-'+crypto.randomUUID()+'@example.test',password=crypto.randomUUID()+crypto.randomUUID()
  const created=await admin.auth.admin.createUser({email,password,email_confirm:true});assert.equal(created.error,null);users.push({id:created.data.user.id})
  const client=createClient(keys.url,keys.publicKey,{auth:{persistSession:false,autoRefreshToken:false}})
  const signed=await client.auth.signInWithPassword({email,password});assert.equal(signed.error,null);users[i].token=signed.data.session.access_token
 }
 const settings={displayName:'Showcase rollout check',showStars:true,showCollections:true,wornStar:null}
 assert.equal((await call({action:'publish',settings,consentVersion:'2026-12-14-v1'})).status,401)
 assert.equal((await call({action:'publish',settings},users[0].token)).status,400)
 assert.deepEqual(await(await call({action:'own'},users[0].token)).json(),{profile:null})
 const published=await call({action:'publish',settings,consentVersion:'2026-12-14-v1'},users[0].token);assert.equal(published.status,200)
 const {profile}=await published.json();assert.match(profile.slug,/^[a-f0-9]{24}$/)
 const visitor=await call({action:'read',slug:profile.slug});assert.equal(visitor.status,200);assert.equal(visitor.headers.get('Cache-Control'),'no-store')
 assert.deepEqual(await visitor.json(),{showcase:{slug:profile.slug,displayName:settings.displayName,starForm:null,collectionIds:[]}})
 checks.push('Confirmed authenticated opt-in publishes an independent name; anonymous visitor gets only allowlisted display fields and no test ownership')
 assert.deepEqual(await(await call({action:'own'},users[1].token)).json(),{profile:null})
 assert.equal((await call({action:'unpublish',accountId:users[0].id},users[1].token)).status,400)
 await call({action:'unpublish'},users[1].token)
 assert.equal((await call({action:'read',slug:profile.slug})).status,200)
 const direct=await fetch(keys.url+'/rest/v1/profile_showcases?select=*',{headers:{apikey:keys.publicKey,Authorization:'Bearer '+users[1].token}});assert.equal(direct.status,403)
 assert.equal((await call({action:'read',slug:profile.slug},null,'https://untrusted.example')).status,403)
 checks.push('Other account cannot read owner settings, target an owner for withdrawal, or access showcase table directly; untrusted origins denied')
 await call({action:'unpublish'},users[0].token)
 assert.equal((await call({action:'read',slug:profile.slug})).status,404)
 const again=await(await call({action:'publish',settings,consentVersion:'2026-12-14-v1'},users[0].token)).json();assert.equal(again.profile.slug,profile.slug)
 const removed=await admin.auth.admin.deleteUser(users[0].id);assert.equal(removed.error,null);users[0].removed=true
 assert.equal((await call({action:'read',slug:profile.slug})).status,404)
 checks.push('Make private stops anonymous reads; republishing keeps the link; account deletion cascades to the public showcase')
}finally{
 for(const user of users)if(!user.removed){const r=await admin.auth.admin.deleteUser(user.id);assert.equal(r.error,null)}
}
const after=await counts();assert.deepEqual(after,before)
const empty=await admin.from('profile_showcases').select('*',{head:true,count:'exact'});assert.equal(empty.error,null);assert.equal(empty.count,0)
await writeFile(output+'/hosted-checks.json',JSON.stringify({at:new Date().toISOString(),checks,before,after,temporaryAccountsRemoved:true,temporaryShowcasesRemoved:true,realPurchases:0},null,2));console.log(JSON.stringify({checks:checks.length,before,after,temporaryAccountsRemoved:true}))
