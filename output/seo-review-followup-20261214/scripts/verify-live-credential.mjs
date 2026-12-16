// Short-lived administrator-only probe. The Stripe key stays in Supabase.
// No provider writes, checkout enablement, migrations or existing function changes.
import assert from 'node:assert/strict'
import {mkdir,writeFile,rm} from 'node:fs/promises'
import {resolve,join,relative} from 'node:path'
import {supabase,target,privateDirectory,projectKeys} from './hosted-payment-tools.mjs'

assert.equal(process.argv.length,2)
assert.equal(target.supabaseProjectRef,'lwdgvjyodnzmfcdrpsbl')
const output=process.env.ZENPLAY_ACTIVATION_EVIDENCE??'planning/zenplay-2/evidence/live-credential-20261214'
const slug='verify-live-key-'+crypto.randomUUID().slice(0,8)
const root=resolve(privateDirectory,slug)
assert(relative(resolve(privateDirectory),root).startsWith('verify-live-key-'))
const expires=Date.now()+10*60*1000
const nonce=crypto.randomUUID()+crypto.randomUUID()
const source=`Deno.serve(async request=>{
  const headers={'Cache-Control':'no-store'};
  const deny=()=>new Response(null,{status:403,headers});
  // Gateway JWT verification plus a one-run capability; do not depend on
  // gateway rewriting of the Authorization header or legacy service-key aliases.
  if(Date.now()>${expires}||request.method!=='POST'||request.headers.get('X-Zenplay-Probe')!==${JSON.stringify(nonce)})return deny();
  if(Deno.env.get('ZENPLAY_LIVE_CHECKOUT_ENABLED')!=='false')return deny();
  const key=Deno.env.get('STRIPE_LIVE_SECRET_KEY');
  if(!/^rk_live_[A-Za-z0-9_]+$/.test(key||''))return Response.json({restrictedLiveKey:false},{headers});
  const checks=[];
  for(const resource of ['prices','charges','checkout/sessions','payment_intents']){
    try{
      const r=await fetch('https://api.stripe.com/v1/'+resource+'?limit=1',{headers:{Authorization:'Bearer '+key,'Stripe-Version':'2026-11-18.endive'},redirect:'error',signal:AbortSignal.timeout(10000)});
      const data=await r.json();
      checks.push({resource,status:r.status,listVerified:r.ok&&data.object==='list',liveObjectsOnly:r.ok&&Array.isArray(data.data)&&data.data.every(item=>item.livemode===true)});
    }catch{checks.push({resource,status:0,listVerified:false,liveObjectsOnly:false})}
  }
  return Response.json({restrictedLiveKey:true,checkoutEnvironmentOff:true,checks,providerWrites:0},{headers});
});`
let deployed=false
let report
try{
  const names=JSON.parse(supabase(['secrets','list','--project-ref',target.supabaseProjectRef,'--output','json'])).map(s=>s.name)
  assert(names.includes('STRIPE_LIVE_SECRET_KEY'))
  assert(names.includes('STRIPE_LIVE_WEBHOOK_SIGNING_SECRET'))
  await mkdir(join(root,'supabase','functions',slug),{recursive:true})
  await writeFile(join(root,'supabase','config.toml'),'project_id = "zenplay-credential-verification"\n')
  await writeFile(join(root,'supabase','functions',slug,'index.ts'),source)
  // Cleanup is attempted even if deployment returns an ambiguous error.
  deployed=true
  supabase(['functions','deploy',slug,'--project-ref',target.supabaseProjectRef,'--workdir',root,'--use-api'])
  const keys=projectKeys()
  const invoke=(auth,capability)=>fetch(keys.url+'/functions/v1/'+slug,{method:'POST',headers:{Authorization:'Bearer '+auth,apikey:keys.publicKey,...(capability?{'X-Zenplay-Probe':capability}:{})},body:'{}',signal:AbortSignal.timeout(60000)})
  const denied=await invoke(keys.publicKey)
  assert([401,403].includes(denied.status),'Public callers must be denied')
  const response=await invoke(keys.serviceKey,nonce)
  assert.equal(response.status,200,'Administrator-only credential probe failed')
  const result=await response.json()
  assert.equal(result.restrictedLiveKey,true)
  assert.equal(result.checkoutEnvironmentOff,true)
  assert.equal(result.checks.length,4)
  for(const check of result.checks){assert.equal(check.status,200);assert.equal(check.listVerified,true);assert.equal(check.liveObjectsOnly,true)}
  report={at:new Date().toISOString(),project:target.supabaseProjectRef,...result,publicCallerDenied:true,secretValuesReturned:false,realStripeSessionsCreated:0,paidServicesAdded:false}
}finally{
  if(deployed){
    supabase(['functions','delete',slug,'--project-ref',target.supabaseProjectRef,'--yes'])
    const functions=JSON.parse(supabase(['functions','list','--project-ref',target.supabaseProjectRef,'--output','json']))
    assert(!functions.some(f=>f.slug===slug),'Temporary probe must be removed')
  }
  await rm(root,{recursive:true,force:true})
}
assert(report)
report.temporaryProbeRemoved=true
await mkdir(output,{recursive:true})
await writeFile(output+'/credential.json',JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify(report))
