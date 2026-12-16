// Executes only the owner's frozen star-only activation plan. Never creates an
// order, Checkout Session, payment, refund or migration.
import assert from 'node:assert/strict'
import {readFile,writeFile,readdir,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {join,relative} from 'node:path'
import {spawnSync} from 'node:child_process'
import {productionProject,account} from './profile-policy-release-tools.mjs'
import {supabase,target,projectKeys,setServerSecrets,readState,testClient} from './hosted-payment-tools.mjs'
import {fingerprintsSql} from './backup/free-backup.mjs'

const prepared='planning/zenplay-2/evidence/star-activation-preparation-20261214'
const output='planning/zenplay-2/evidence/star-activation-live-20261214'
const expected='3383043ea7d68878c0e4dbab33c96b9f58820a12674c15b3e7bb21249aaf4d91'
const [command,approval,...extra]=process.argv.slice(2)
assert(['stage','publish','arm','open','close','status'].includes(command)&&extra.length===0)
assert(command==='status'?approval===undefined:approval==='--approved='+expected)
assert.equal(target.supabaseProjectRef,'lwdgvjyodnzmfcdrpsbl')
await mkdir(output,{recursive:true})
const json=async path=>JSON.parse(await readFile(path,'utf8'))
const save=async(name,value)=>writeFile(output+'/'+name+'.json',JSON.stringify(value,null,2)+'\n')
const sha=x=>createHash('sha256').update(x).digest('hex')
const plan=await json(prepared+'/activation-plan/actions.json'),c=await json(prepared+'/candidate.json')
const {planSha256,...unsigned}=plan;assert.equal(planSha256,expected);assert.equal(sha(JSON.stringify(unsigned)),expected)
assert.equal(c.candidateSha256,plan.candidateSha256)
assert.equal(sha(JSON.stringify({source:c.sourceSha256,artifacts:c.artifactsSha256,environment:c.buildEnvironment})),c.candidateSha256)
const sqlFiles={}
for(const [file,key]of [['stage-ready.sql','stageSqlSha256'],['open-checkout.sql','openSqlSha256']]){sqlFiles[file]=await readFile(prepared+'/activation-plan/'+file,'utf8');assert.equal(sha(sqlFiles[file]),plan[key])}
const {pgBin}=await json(join(process.env.LOCALAPPDATA,'ZenPlayBackup/settings.json'))
const dry=supabase(['db','dump','--linked','--project-ref',target.supabaseProjectRef,'--schema','public','--dry-run','--agent','no'])
const env={...Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^PG/i.test(k))),PGSSLMODE:'require',PGCONNECT_TIMEOUT:'20',PGOPTIONS:'-c statement_timeout=60000'}
for(const name of ['PGHOST','PGPORT','PGUSER','PGPASSWORD','PGDATABASE']){
 const value=dry.match(new RegExp(`^export ${name}="([^\\n]*)"\\s*$`,'m'))?.[1]
 assert(value&&!/[\r\n]/.test(value));env[name]=value.replace(/\\(["\\$`])/g,'$1')
}
assert(env.PGHOST.endsWith('.supabase.com'));assert.equal(env.PGDATABASE,'postgres')
const query=sql=>{const r=spawnSync(join(pgBin,'psql.exe'),['-X','-qAt','-v','ON_ERROR_STOP=1'],{env,input:'set role postgres; '+sql,windowsHide:true,encoding:'utf8',timeout:120000});if(r.status!==0)throw Error('Activation SQL failed; private provider output withheld');return r.stdout.trim()}
const fingerprints=()=>JSON.parse(query(fingerprintsSql(['support_payments','support_payment_events','profile_star_purchase_confirmations'].map(name=>({schema:'public',name})))))
const inventory=()=>JSON.parse(query(`select json_build_object(
 'global',(select row_to_json(c) from(select checkout_enabled,policies_ready,contract_delivery_ready from public.commerce_live_control)c),
 'stars',(select row_to_json(c) from(select test_checkout_enabled,live_checkout_enabled,live_terms_version from public.profile_star_control)c),
 'offers',(select json_agg(c order by id) from(select id,amount_minor,currency,live_qualified,live_terms_version from public.commerce_offers)c),
 'payments',(select count(*) from public.support_payments),'events',(select count(*) from public.support_payment_events),
 'confirmations',(select count(*) from public.profile_star_purchase_confirmations),
 'livePayments',(select count(*) from public.support_payments where provider_livemode));`))
const switches=async(global,stars)=>{
 const names=JSON.parse(supabase(['secrets','list','--project-ref',target.supabaseProjectRef,'--output','json']))
 for(const [name,value]of Object.entries({ZENPLAY_LIVE_CHECKOUT_ENABLED:String(global),ZENPLAY_STAR_LIVE_ENABLED:String(stars),ZENPLAY_STAR_TEST_ENABLED:'false'}))assert.equal(names.find(x=>x.name===name)?.value??names.find(x=>x.name===name)?.digest,sha(value),'Unexpected switch '+name)
}
const ready=(i,open)=>{
 assert.deepEqual(i.global,{checkout_enabled:open,policies_ready:true,contract_delivery_ready:true})
 assert.equal(i.stars.test_checkout_enabled,false);assert.equal(i.stars.live_checkout_enabled,true);assert.equal(i.stars.live_terms_version,plan.termsVersion)
 const qualified=i.offers.filter(x=>x.live_qualified);assert.equal(qualified.length,1);assert.equal(qualified[0].id,'profile_star_2_gbp');assert.equal(qualified[0].amount_minor,200);assert.equal(qualified[0].currency,'GBP');assert.equal(qualified[0].live_terms_version,plan.termsVersion)
}
const providers=async()=>{
 const p=await json(output+'/stripe-product.json'),price=await json(output+'/stripe-price.json'),hook=await json(output+'/stripe-webhook.json'),a=await json(output+'/stripe-account-readiness.json')
 assert.equal(p.id,plan.product);assert.equal(p.active,true);assert.equal(p.livemode,true)
 assert.equal(price.id,plan.price);assert.equal(price.product,p.id);assert.equal(price.active,true);assert.equal(price.unit_amount,200);assert.equal(price.currency,'gbp');assert.equal(price.type,'one_time');assert.equal(price.recurring,null)
 const old=await json(prepared+'/stripe-read-only.json');assert.equal(price.tax_behavior,old.price.tax_behavior)
 assert.equal(hook.id,plan.webhook);assert.equal(hook.status,'enabled');assert.equal(hook.url,old.webhook.url);assert.equal(hook.api_version,old.webhook.api_version);assert.deepEqual(hook.enabled_events,old.webhook.enabled_events)
 assert.equal(a.id,plan.stripeAccount);assert(a.charges_enabled&&a.payouts_enabled&&a.details_submitted);assert.equal(a.requirements.disabled_reason,null)
}
const closedCheckout=async()=>{
 assert.equal(inventory().global.checkout_enabled,false)
 const keys=projectKeys(),{users}=await readState(),{session}=await testClient(keys,users[0])
 const r=await fetch(keys.url+'/functions/v1/create-profile-checkout',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://playadfree.games',Authorization:'Bearer '+session.access_token,apikey:keys.publicKey},body:'{}',signal:AbortSignal.timeout(15000)})
 assert.equal(r.status,503);return r.status
}
const freshBackup=async()=>{
 const b=await json(join(process.env.LOCALAPPDATA,'ZenPlayBackup/last-run.json'))
 assert.equal(b.status,'complete');assert.equal(b.external?.status,'verified');assert(b.encrypted);assert.equal(b.project,target.supabaseProjectRef)
 const age=Date.now()-Date.parse(b.at);assert(age>=0&&age<15*60*1000,'Fresh verified pre-activation backup required')
 return b
}
const artifacts=async()=>{
 for(const [file,digest]of Object.entries(c.sourceSha256))assert.equal(sha(await readFile(join(c.stage,file))),digest,'Candidate source changed: '+file)
 const found={};const scan=async dir=>{for(const e of await readdir(dir,{withFileTypes:true})){const path=join(dir,e.name);if(e.isDirectory())await scan(path);else found[relative(join(c.stage,'dist'),path).replaceAll('\\','/')]=sha(await readFile(path))}};await scan(join(c.stage,'dist'));assert.deepEqual(found,c.artifactsSha256)
}
if(command==='status'){
 const report={at:new Date().toISOString(),...inventory(),fingerprints:fingerprints()}
 await save('final-state',report);console.log(JSON.stringify(report));process.exit(0)
}
if(command==='close'){
 query(await readFile(prepared+'/activation-plan/close-new-checkout.sql','utf8'))
 const after=inventory();assert.equal(after.global.checkout_enabled,false)
 await save('closed-emergency',{at:new Date().toISOString(),inventory:after,financialWebhooksPreserved:true})
 console.log('Closed new checkout; financial webhook and existing orders preserved');process.exit(0)
}
await providers()
if(command==='stage'){
 const p=await productionProject();assert.equal(p.canonical_deployment.id,c.previousDeployment);assert.equal(p.deployment_configs.production.env_vars.VITE_PROFILE_REVIEW_ONLY.value,'true')
 await artifacts();await switches(false,false);const b=await freshBackup(),before=inventory();assert.equal(before.livePayments,0);assert.equal(before.global.checkout_enabled,false);assert(before.offers.every(x=>!x.live_qualified))
 const key=await json(output+'/credential.json');assert(key.restrictedLiveKey&&key.checkoutEnvironmentOff&&key.temporaryProbeRemoved);assert(Date.now()-Date.parse(key.at)<15*60*1000)
 await save('backup-before',b);await save('before',{at:new Date().toISOString(),inventory:before,fingerprints:fingerprints()})
 await setServerSecrets({ZENPLAY_STAR_LIVE_ENABLED:'true'})
 query(sqlFiles['stage-ready.sql'])
 const after=inventory();ready(after,false);await switches(false,true);assert.deepEqual(fingerprints(),(await json(output+'/before.json')).fingerprints)
 const disabledCheckoutStatus=await closedCheckout();await save('staged',{at:new Date().toISOString(),inventory:after,disabledCheckoutStatus,globalCheckoutOpened:false,planSha256:expected});console.log('PASS star-only readiness staged; global checkout remains closed (503)')
}
if(command==='publish'){
 ready(inventory(),false);await switches(false,true);await artifacts();await freshBackup()
 const p=await productionProject();assert.equal(p.canonical_deployment.id,c.previousDeployment);assert.equal(p.production_branch,'main')
 const vars=p.deployment_configs.production.env_vars;assert.equal(vars.VITE_PUBLIC_SHOWCASES_ENABLED.value,'true');assert.equal(vars.VITE_ACCOUNT_SYNC_ENABLED.value,'true');assert.equal(vars.VITE_PROFILE_STARS_MODE.value,'live');assert.equal(vars.VITE_PROFILE_REVIEW_ONLY.value,'true')
 assert(!p.deployment_configs.production.web_analytics_tag&&!p.deployment_configs.production.web_analytics_token)
 const config=await readFile(join(process.env.APPDATA,'xdg.config/.wrangler/config/default.toml'),'utf8'),token=config.match(/^oauth_token\s*=\s*"([^"]+)"/m)?.[1];assert(token)
 const patched={...vars,VITE_PROFILE_REVIEW_ONLY:{type:'plain_text',value:'false'}}
 const response=await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/pages/projects/zenplay`,{method:'PATCH',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({deployment_configs:{production:{env_vars:patched}}}),signal:AbortSignal.timeout(30000)})
 assert(response.ok&&(await response.json()).success,'Production configuration update failed')
 const configured=await productionProject();assert.deepEqual(configured.deployment_configs.production.env_vars,patched);assert.deepEqual(configured.deployment_configs.preview,p.deployment_configs.preview);assert.equal(configured.canonical_deployment.id,c.previousDeployment)
 const cli='C:/Users/trigg/AppData/Local/npm-cache/_npx/5b1755f15b6fdad9/node_modules/wrangler/bin/wrangler.js'
 const r=spawnSync(process.execPath,[cli,'pages','deploy',join(c.stage,'dist'),'--project-name','zenplay','--branch','main','--commit-hash',c.baseCommit,'--commit-dirty=true','--commit-message','Activate owner-approved GBP 2 profile stars only'],{encoding:'utf8',windowsHide:true,maxBuffer:10*1024*1024,env:{...process.env,CLOUDFLARE_ACCOUNT_ID:account,WRANGLER_SEND_METRICS:'false'}})
 await writeFile(output+'/publish.log',(r.stdout??'')+(r.stderr??''));assert.equal(r.status,0,'Deployment upload failed; checkout remains closed')
 const found=[...(r.stdout??'').matchAll(/https:\/\/([a-z0-9]+)\.zenplay\.pages\.dev/g)];assert(found.length);const deploymentUrl=found.at(-1)[0],prefix=found.at(-1)[1]
 let live;for(let n=0;n<15;n++){live=await productionProject();if(live.canonical_deployment.id.startsWith(prefix)&&live.canonical_deployment.latest_stage.status==='success')break;await new Promise(r=>setTimeout(r,1000))}
 assert(live.canonical_deployment.id.startsWith(prefix));assert.equal(live.canonical_deployment.latest_stage.status,'success');ready(inventory(),false);assert.deepEqual(fingerprints(),(await json(output+'/before.json')).fingerprints)
 const report={at:new Date().toISOString(),deploymentId:live.canonical_deployment.id,deploymentUrl,previousDeployment:c.previousDeployment,candidateSha256:c.candidateSha256,planSha256:expected,baseCommit:c.baseCommit,reviewCheckoutLocked:false,globalCheckoutOpened:false,accountSyncPreserved:true,publicShowcasesPreserved:true,analyticsDisabled:true,noRealPurchase:true}
 await save('published',report)
 const files={};for(const [file,sha256]of Object.entries(c.sourceSha256))files[file]={sha256,base64:(await readFile(join(c.stage,file))).toString('base64')}
 const recovery={format:'zenplay-deployed-source-delta',version:1,capturedAt:report.at,deploymentId:report.deploymentId,baseGitCommit:c.baseCommit,files,artifactsSha256:c.artifactsSha256,buildEnvironment:c.buildEnvironment,requiredPublicBrowserVariableNames:['VITE_SUPABASE_URL','VITE_SUPABASE_PUBLISHABLE_KEY'],liveCheckoutEnabled:false,reviewCheckoutLocked:false}
 await writeFile('scripts/backup/recovery/deployed-live-stars-20261214.json',JSON.stringify(recovery,null,2)+'\n');console.log(JSON.stringify(report))
}
if(command==='arm'){
 ready(inventory(),false);let alreadyArmed=false;try{await switches(false,true)}catch{await switches(true,true);alreadyArmed=true}
 const published=await json(output+'/published.json'),publicProof=await json(output+'/public-artifacts.json'),browser=await json(output+'/browser-closed.json')
 assert.equal(publicProof.deploymentId,published.deploymentId);assert.equal(browser.deploymentId,published.deploymentId);assert.equal(browser.checkoutRequests,0);assert.equal(browser.checkoutAvailable,false)
 const p=await productionProject();assert.equal(p.canonical_deployment.id,published.deploymentId);assert.equal(p.deployment_configs.production.env_vars.VITE_PROFILE_REVIEW_ONLY.value,'false')
 if(!alreadyArmed)await setServerSecrets({ZENPLAY_LIVE_CHECKOUT_ENABLED:'true'});await switches(true,true);ready(inventory(),false)
 const disabledCheckoutStatus=await closedCheckout();await save('armed',{at:new Date().toISOString(),databaseCheckoutEnabled:false,environmentEnabled:true,disabledCheckoutStatus});console.log('PASS environment armed; database still refuses checkout (503)')
}
if(command==='open'){
 await switches(true,true);ready(inventory(),false);await artifacts();await freshBackup();assert.equal((await json(output+'/armed.json')).databaseCheckoutEnabled,false)
 const published=await json(output+'/published.json'),p=await productionProject();assert.equal(p.canonical_deployment.id,published.deploymentId)
 const providerCheck=await json(output+'/stripe-post-enable.json');assert(providerCheck.product.active&&providerCheck.price.active);assert.equal(providerCheck.webhook.status,'enabled');assert(Date.now()-Date.parse(providerCheck.at)<15*60*1000)
 assert.deepEqual(fingerprints(),(await json(output+'/before.json')).fingerprints)
 query(sqlFiles['open-checkout.sql'])
 const after=inventory();ready(after,true);assert.equal(after.livePayments,0);assert.deepEqual(fingerprints(),(await json(output+'/before.json')).fingerprints)
 await save('opened',{at:new Date().toISOString(),planSha256:expected,candidateSha256:c.candidateSha256,deploymentId:published.deploymentId,inventory:after,financialRowsUnchanged:true,realPurchaseMade:false,checkoutSessionsCreatedByActivation:0})
 console.log('PASS live checkout opened for GBP 2 profile stars only; no real purchase made')
}
