// Exact owner-reviewed artifacts only. No rebuild, Git push or backend writes.
import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { join, relative } from 'node:path'
import { spawnSync } from 'node:child_process'
import { productionProject, account } from './profile-policy-release-tools.mjs'
import { projectKeys, adminClient } from './hosted-payment-tools.mjs'
const expected='62de69558bf6be8fb630e291a871783f77ca94987101c567dfdf1053c1cca3ab'
const args=process.argv.slice(2);assert(args.length===0||(args.length===1&&args[0]==='--publish-approved='+expected))
const publish=args.length===1,prepared='planning/zenplay-2/evidence/profile-policy-review-20261214'
const output='planning/zenplay-2/evidence/profile-policy-published-20261214'
await mkdir(output,{recursive:true})
const c=JSON.parse(await readFile(prepared+'/candidate.json','utf8'))
const proof=JSON.parse(await readFile(prepared+'/verification.json','utf8'))
const design=JSON.parse(await readFile(prepared+'/solitaire/results.json','utf8'))
const sha=b=>createHash('sha256').update(b).digest('hex')
assert.equal(c.candidateSha256,expected);assert.equal(proof.candidateSha256,expected)
assert(c.buildPassed&&c.reviewCheckoutLocked&&proof.actualTermsDownloadMatched&&proof.finalTypecheckBuildSeoPassed)
assert.equal(proof.checkoutRequests,0);assert.equal(design.results.length,8)
for(const [file,hash]of Object.entries(c.sourceSha256)){assert(!file.includes('..'));assert.equal(sha(await readFile(join(c.stage,file))),hash,'Candidate source changed: '+file)}
const artifacts={};const dist=join(c.stage,'dist')
const scan=async dir=>{for(const e of await readdir(dir,{withFileTypes:true})){const file=join(dir,e.name);if(e.isDirectory())await scan(file);else artifacts[relative(dist,file).replaceAll('\\','/')]=sha(await readFile(file))}}
await scan(dist);assert.deepEqual(artifacts,c.artifactsSha256)
assert.equal(sha(JSON.stringify({source:c.sourceSha256,artifacts:c.artifactsSha256,environment:c.buildEnvironment})),expected)
const p=await productionProject();assert.equal(p.canonical_deployment.id,c.previousDeployment,'Production changed; preserve the new release baseline')
assert.equal(p.production_branch,'main')
const vars=p.deployment_configs.production.env_vars??{}
assert.equal(vars.VITE_ACCOUNT_SYNC_ENABLED?.value,'true')
for(const name of ['VITE_SUPPORT_CHECKOUT_MODE','VITE_PROFILE_STARS_PREVIEW','VITE_ZENPLAY_LIVE_CHECKOUT','VITE_PUBLIC_SHOWCASES_ENABLED'])assert(!vars[name]?.value)
assert(!p.deployment_configs.production.web_analytics_tag&&!p.deployment_configs.production.web_analytics_token)
const admin=adminClient(projectKeys())
const inventory=async()=>{
 const count=async(table,filter)=>{let q=admin.from(table).select('*',{head:true,count:'exact'});if(filter)q=filter(q);const r=await q;assert.equal(r.error,null);return r.count}
 const one=async(table,columns)=>{const r=await admin.from(table).select(columns).single();assert.equal(r.error,null);return r.data}
 const global=await one('commerce_live_control','checkout_enabled,policies_ready,contract_delivery_ready'),stars=await one('profile_star_control','test_checkout_enabled,live_checkout_enabled')
 assert.deepEqual(global,{checkout_enabled:false,policies_ready:false,contract_delivery_ready:false});assert.deepEqual(stars,{test_checkout_enabled:false,live_checkout_enabled:false})
 const livePayments=await count('support_payments',q=>q.eq('provider_livemode',true)),liveQualified=await count('commerce_offers',q=>q.eq('live_qualified',true))
 assert.equal(livePayments,0);assert.equal(liveQualified,0)
 return{global,stars,livePayments,liveQualified,payments:await count('support_payments'),events:await count('support_payment_events')}
}
const before=await inventory()
await writeFile(output+'/preflight.json',JSON.stringify({at:new Date().toISOString(),candidateSha256:expected,currentDeployment:p.canonical_deployment.id,sourceFiles:Object.keys(c.sourceSha256).length,artifactFiles:Object.keys(artifacts).length,before,accountSyncPreserved:true,analyticsOff:true,liveCheckoutOff:true,readOnly:true},null,2)+'\n')
console.log('PASS exact candidate hashes, production baseline and disabled-payment preflight')
if(!publish)process.exit(0)
const backup=JSON.parse(await readFile(join(process.env.LOCALAPPDATA,'ZenPlayBackup/last-run.json'),'utf8'))
assert.equal(backup.status,'complete');assert.equal(backup.external?.status,'verified');assert.equal(backup.encrypted,true);assert.equal(backup.project,'lwdgvjyodnzmfcdrpsbl')
const age=Date.now()-Date.parse(backup.at);assert(age>=0&&age<15*60*1000,'Fresh encrypted PC/E: backup required')
await writeFile(output+'/backup-before.json',JSON.stringify(backup,null,2)+'\n')
const config=await readFile(join(process.env.APPDATA,'xdg.config/.wrangler/config/default.toml'),'utf8')
const token=config.match(/^oauth_token\s*=\s*"([^"]+)"/m)?.[1];assert(token)
const patched={...vars,VITE_PROFILE_STARS_MODE:{type:'plain_text',value:'live'},VITE_PROFILE_REVIEW_ONLY:{type:'plain_text',value:'true'}}
const r=await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/pages/projects/zenplay`,{method:'PATCH',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({deployment_configs:{production:{env_vars:patched}}}),signal:AbortSignal.timeout(30000)})
const response=await r.json();assert(r.ok&&response.success,'Review-flag configuration failed; provider details withheld')
const configured=await productionProject();assert.equal(configured.canonical_deployment.id,c.previousDeployment)
assert.deepEqual(configured.deployment_configs.production.env_vars,patched,'Unexpected production variable change')
assert.deepEqual(configured.deployment_configs.preview,p.deployment_configs.preview,'Preview configuration must be preserved')
await writeFile(output+'/review-settings.json',JSON.stringify({at:new Date().toISOString(),onlyChangedFlags:{VITE_PROFILE_STARS_MODE:'live',VITE_PROFILE_REVIEW_ONLY:'true'},accountSyncEnabled:true,liveCheckoutEnabled:false,existingVariablesPreserved:true,previewConfigurationPreserved:true},null,2)+'\n')
console.log('Persisted approved live-read and purchase-lock browser flags only')
const cli='C:/Users/trigg/AppData/Local/npm-cache/_npx/5b1755f15b6fdad9/node_modules/wrangler/bin/wrangler.js'
const deployment=spawnSync(process.execPath,[cli,'pages','deploy',dist,'--project-name','zenplay','--branch','main','--commit-hash',c.baseCommit,'--commit-dirty=true','--commit-message','Publish approved Profile and policy with purchases locked for phone review'],{windowsHide:true,encoding:'utf8',maxBuffer:10*1024*1024,env:{...process.env,CLOUDFLARE_ACCOUNT_ID:account,WRANGLER_SEND_METRICS:'false'}})
await writeFile(output+'/publish.log',(deployment.stdout??'')+(deployment.stderr??''));assert.equal(deployment.status,0,'Deployment upload failed; see evidence log')
const found=[...(deployment.stdout??'').matchAll(/https:\/\/([a-z0-9]+)\.zenplay\.pages\.dev/g)];assert(found.length)
const deploymentUrl=found.at(-1)[0],prefix=found.at(-1)[1]
let live
for(let i=0;i<15;i++){live=await productionProject();if(live.canonical_deployment.id.startsWith(prefix)&&live.canonical_deployment.latest_stage.status==='success')break;await new Promise(r=>setTimeout(r,1000))}
assert(live.canonical_deployment.id.startsWith(prefix));assert.equal(live.canonical_deployment.latest_stage.status,'success')
const after=await inventory();assert.deepEqual(after,before)
const report={at:new Date().toISOString(),candidateSha256:expected,deploymentId:live.canonical_deployment.id,deploymentUrl,previousDeployment:c.previousDeployment,origin:'https://playadfree.games',baseCommit:c.baseCommit,sourceFiles:Object.keys(c.sourceSha256).length,artifactFiles:Object.keys(artifacts).length,before,after,reviewCheckoutLocked:true,liveCheckoutEnabled:false,accountSyncPreserved:true,analyticsDisabled:true,publicSharingEnabled:false,gitPushed:false,backendChanged:false}
await writeFile(output+'/published.json',JSON.stringify(report,null,2)+'\n')
const files={}
for(const [file,sha256]of Object.entries(c.sourceSha256))files[file]={sha256,base64:(await readFile(join(c.stage,file))).toString('base64')}
const recovery={format:'zenplay-deployed-source-delta',version:1,capturedAt:report.at,deploymentId:report.deploymentId,baseGitCommit:c.baseCommit,files,artifactsSha256:artifacts,buildEnvironment:{CF_PAGES:'1',CF_PAGES_BRANCH:'main',ZENPLAY_PRODUCTION_BRANCH:'main',VITE_ACCOUNT_SYNC_ENABLED:'true',VITE_PROFILE_STARS_MODE:'live',VITE_PROFILE_REVIEW_ONLY:'true'},requiredPublicBrowserVariableNames:['VITE_SUPABASE_URL','VITE_SUPABASE_PUBLISHABLE_KEY'],liveCheckoutEnabled:false,reviewCheckoutLocked:true}
const recoveryPath='scripts/backup/recovery/deployed-profile-policy-20261214.json'
await writeFile(recoveryPath,JSON.stringify(recovery,null,2)+'\n')
await writeFile(output+'/source-recovery.json',JSON.stringify({at:report.at,deploymentId:report.deploymentId,recoveryPath,sourceFiles:Object.keys(files).length,sha256:sha(JSON.stringify(recovery))},null,2)+'\n')
console.log(JSON.stringify(report))
