// Publish only the verified isolated artifacts; no build, push or payment activation.
import assert from 'node:assert/strict'
import { readFile, writeFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { join, relative } from 'node:path'
import { spawnSync } from 'node:child_process'
import { productionProject, account } from './profile-policy-release-tools.mjs'
import { projectKeys, adminClient } from './hosted-payment-tools.mjs'
const output='planning/zenplay-2/evidence/showcase-hosted-20261214'
const c=JSON.parse(await readFile(output+'/candidate.json','utf8')),sha=b=>createHash('sha256').update(b).digest('hex')
const approved='3482b8381efe5cb0c143e77e9b8ea920b66dcba5d370c74a4f985a90bc7ee8ab'
assert.equal(c.candidateSha256,approved);assert(c.buildPassed&&c.checkoutLocked&&c.explicitUpdateReload)
const browser=JSON.parse(await readFile(output+'/candidate-browser.json','utf8')),hosted=JSON.parse(await readFile(output+'/hosted-checks.json','utf8'))
const design=JSON.parse(await readFile(output+'/solitaire/results.json','utf8'))
assert.equal(browser.candidateSha256,approved);assert.equal(browser.checkoutRequests,0);assert.equal(hosted.checks.length,3);assert.equal(design.results.length,8)
const regression=JSON.parse(await readFile(output+'/browser-regression.json','utf8'));assert.equal(regression.candidateSha256,approved);assert(regression.passed&&regression.explicitUpdateReload&&regression.retainedLocalData)
for(const[file,hash]of Object.entries(c.sourceSha256)){assert(!file.includes('..'));assert.equal(sha(await readFile(join(c.stage,file))),hash,file)}
const artifacts={},dist=join(c.stage,'dist')
const scan=async dir=>{for(const e of await readdir(dir,{withFileTypes:true})){const file=join(dir,e.name);if(e.isDirectory())await scan(file);else artifacts[relative(dist,file).replaceAll('\\','/')]=sha(await readFile(file))}}
await scan(dist);assert.deepEqual(artifacts,c.artifactsSha256)
assert.equal(sha(JSON.stringify({source:c.sourceSha256,artifacts,environment:c.buildEnvironment})),approved)
const p=await productionProject();assert.equal(p.canonical_deployment.id,c.previousDeployment,'Production changed; rebase release first');assert.equal(p.production_branch,'main')
const vars=p.deployment_configs.production.env_vars
assert.equal(vars.VITE_ACCOUNT_SYNC_ENABLED?.value,'true');assert.equal(vars.VITE_PROFILE_REVIEW_ONLY?.value,'true');assert.equal(vars.VITE_PROFILE_STARS_MODE?.value,'live')
for(const name of ['VITE_SUPPORT_CHECKOUT_MODE','VITE_PROFILE_STARS_PREVIEW','VITE_ZENPLAY_LIVE_CHECKOUT'])assert(!vars[name]?.value)
assert(!p.deployment_configs.production.web_analytics_tag&&!p.deployment_configs.production.web_analytics_token)
const admin=adminClient(projectKeys())
const inventory=async()=>{
 const count=async(table,live=false)=>{let q=admin.from(table).select('*',{head:true,count:'exact'});if(live)q=q.eq('provider_livemode',true);const r=await q;assert.equal(r.error,null);return r.count}
 const one=async(table,columns)=>{const r=await admin.from(table).select(columns).single();assert.equal(r.error,null);return r.data}
 const global=await one('commerce_live_control','checkout_enabled,policies_ready,contract_delivery_ready'),stars=await one('profile_star_control','test_checkout_enabled,live_checkout_enabled')
 assert.deepEqual(global,{checkout_enabled:false,policies_ready:false,contract_delivery_ready:false});assert.deepEqual(stars,{test_checkout_enabled:false,live_checkout_enabled:false})
 const livePayments=await count('support_payments',true);assert.equal(livePayments,0)
 return{global,stars,livePayments,payments:await count('support_payments'),events:await count('support_payment_events')}
}
const before=await inventory()
const backup=JSON.parse(await readFile(output+'/existing-backup.json','utf8'));assert(backup.status==='complete'&&backup.external?.status==='verified'&&backup.encrypted)
const config=await readFile(join(process.env.APPDATA,'xdg.config/.wrangler/config/default.toml'),'utf8'),token=config.match(/^oauth_token\s*=\s*"([^"]+)"/m)?.[1];assert(token)
const patched={...vars,VITE_PUBLIC_SHOWCASES_ENABLED:{type:'plain_text',value:'true'}}
const r=await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/pages/projects/zenplay`,{method:'PATCH',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({deployment_configs:{production:{env_vars:patched}}}),signal:AbortSignal.timeout(30000)})
const response=await r.json();assert(r.ok&&response.success,'Showcase build flag failed; provider details withheld')
const configured=await productionProject();assert.equal(configured.canonical_deployment.id,c.previousDeployment);assert.deepEqual(configured.deployment_configs.production.env_vars,patched);assert.deepEqual(configured.deployment_configs.preview,p.deployment_configs.preview)
await writeFile(output+'/frontend-settings.json',JSON.stringify({at:new Date().toISOString(),onlyChangedFlag:'VITE_PUBLIC_SHOWCASES_ENABLED=true',existingVariablesPreserved:true,checkoutLocked:true,analyticsOff:true},null,2))
const cli='C:/Users/trigg/AppData/Local/npm-cache/_npx/5b1755f15b6fdad9/node_modules/wrangler/bin/wrangler.js'
const deployed=spawnSync(process.execPath,[cli,'pages','deploy',dist,'--project-name','zenplay','--branch','main','--commit-hash',c.baseCommit,'--commit-dirty=true','--commit-message','Publish approved collection hub and opt-in public showcases'],{windowsHide:true,encoding:'utf8',maxBuffer:10*1024*1024,env:{...process.env,CLOUDFLARE_ACCOUNT_ID:account,WRANGLER_SEND_METRICS:'false'}})
await writeFile(output+'/publish.log',(deployed.stdout??'')+(deployed.stderr??''));assert.equal(deployed.status,0,'Upload failed; see publish log')
const found=[...(deployed.stdout??'').matchAll(/https:\/\/([a-z0-9]+)\.zenplay\.pages\.dev/g)];assert(found.length)
const deploymentUrl=found.at(-1)[0],prefix=found.at(-1)[1];let live
for(let i=0;i<15;i++){live=await productionProject();if(live.canonical_deployment.id.startsWith(prefix)&&live.canonical_deployment.latest_stage.status==='success')break;await new Promise(r=>setTimeout(r,1000))}
assert(live.canonical_deployment.id.startsWith(prefix));assert.equal(live.canonical_deployment.latest_stage.status,'success')
const after=await inventory();assert.deepEqual(after,before)
const report={at:new Date().toISOString(),candidateSha256:approved,deploymentId:live.canonical_deployment.id,deploymentUrl,previousDeployment:c.previousDeployment,origin:'https://playadfree.games',baseCommit:c.baseCommit,before,after,checkoutLocked:true,analyticsOff:true,publicSharingEnabled:true,accountSyncPreserved:true,gitPushed:false}
await writeFile(output+'/published.json',JSON.stringify(report,null,2))
const files={};for(const[file,sha256]of Object.entries(c.sourceSha256))files[file]={sha256,base64:(await readFile(join(c.stage,file))).toString('base64')}
const recovery={format:'zenplay-deployed-source-delta',version:1,capturedAt:report.at,deploymentId:report.deploymentId,baseGitCommit:c.baseCommit,files,artifactsSha256:artifacts,buildEnvironment:c.buildEnvironment,requiredPublicBrowserVariableNames:['VITE_SUPABASE_URL','VITE_SUPABASE_PUBLISHABLE_KEY'],liveCheckoutEnabled:false,reviewCheckoutLocked:true}
await writeFile('scripts/backup/recovery/deployed-public-showcases-20261214.json',JSON.stringify(recovery,null,2)+'\n')
console.log(JSON.stringify(report))
