import assert from 'node:assert/strict'
import {readFile,writeFile,readdir} from 'node:fs/promises'
import {join,relative} from 'node:path'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {cloudflare,cloudflareAccount,output,database,inventorySql} from './account-sync-rollout-tools.mjs'
assert.deepEqual(process.argv.slice(2),['--publish-approved'])
const c=JSON.parse(await readFile(output+'/candidate.json','utf8')),backend=JSON.parse(await readFile(output+'/backend-deployed.json','utf8'))
assert.equal(backend.databaseAssertions,19)
const design=JSON.parse(await readFile(output+'/solitaire/results.json','utf8'));assert.equal(design.results.length,8)
const sha=b=>createHash('sha256').update(b).digest('hex')
for(const [name,expected]of Object.entries(c.sourceSha256))assert.equal(sha(await readFile(join(c.stage,name))),expected)
const p=await cloudflare();assert.equal(p.canonical_deployment.id,c.previousDeployment,'Production changed; rebuild over the new baseline')
const inventory=JSON.parse((await database())(inventorySql));assert.equal(inventory.livePayments,0);assert.deepEqual(inventory.liveControls,{checkout_enabled:false,policies_ready:false,contract_delivery_ready:false})
const vars=p.deployment_configs.production.env_vars
for(const name of ['VITE_SUPPORT_CHECKOUT_MODE','VITE_PROFILE_STARS_PREVIEW','VITE_PROFILE_STARS_MODE','VITE_ZENPLAY_LIVE_CHECKOUT'])assert(!vars[name]?.value)
assert(!p.deployment_configs.production.web_analytics_tag&&!p.deployment_configs.production.web_analytics_token)
const dist=join(c.stage,'dist'),artifacts={}
const walk=async dir=>{for(const f of await readdir(dir,{withFileTypes:true})){const path=join(dir,f.name);if(f.isDirectory())await walk(path);else artifacts[relative(dist,path).replaceAll('\\','/')]=sha(await readFile(path))}};await walk(dist)
await writeFile(output+'/artifacts.json',JSON.stringify(artifacts,null,2)+'\n')
await cloudflare('',{method:'PATCH',body:JSON.stringify({deployment_configs:{production:{env_vars:{...vars,VITE_ACCOUNT_SYNC_ENABLED:{type:'plain_text',value:'true'}}}}})})
const configured=await cloudflare();assert.equal(configured.deployment_configs.production.env_vars.VITE_ACCOUNT_SYNC_ENABLED.value,'true')
for(const [name,value]of Object.entries(vars))assert.deepEqual(configured.deployment_configs.production.env_vars[name],value)
const cli='C:/Users/trigg/AppData/Local/npm-cache/_npx/5b1755f15b6fdad9/node_modules/wrangler/bin/wrangler.js'
const r=spawnSync(process.execPath,[cli,'pages','deploy',dist,'--project-name','zenplay','--branch','main','--commit-hash',c.baseCommit,'--commit-dirty=true','--commit-message','Enable approved optional account continuity'],{windowsHide:true,encoding:'utf8',env:{...process.env,CLOUDFLARE_ACCOUNT_ID:cloudflareAccount,WRANGLER_SEND_METRICS:'false'},maxBuffer:10*1024*1024})
await writeFile(output+'/publish.log',(r.stdout??'')+(r.stderr??''));assert.equal(r.status,0,'Upload failed; use recorded rollback procedure')
const live=await cloudflare();assert.notEqual(live.canonical_deployment.id,c.previousDeployment)
const report={at:new Date().toISOString(),deploymentId:live.canonical_deployment.id,previousDeployment:c.previousDeployment,origin:'https://playadfree.games',sourceFiles:Object.keys(c.sourceSha256).length,artifacts:Object.keys(artifacts).length,liveCheckoutEnabled:false,analyticsDisabled:true,gitPushed:false}
await writeFile(output+'/published.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report))
const files={};for(const [name,sha256]of Object.entries(c.sourceSha256))files[name]={sha256,base64:(await readFile(join(c.stage,name))).toString('base64')}
await writeFile('scripts/backup/recovery/deployed-account-sync-20261214.json',JSON.stringify({format:'zenplay-deployed-source-delta',version:1,capturedAt:report.at,deploymentId:report.deploymentId,baseGitCommit:c.baseCommit,files,artifactsSha256:artifacts,buildEnvironment:{CF_PAGES:'1',CF_PAGES_BRANCH:'main',ZENPLAY_PRODUCTION_BRANCH:'main',VITE_ACCOUNT_SYNC_ENABLED:'true'},requiredPublicBrowserVariableNames:['VITE_SUPABASE_URL','VITE_SUPABASE_PUBLISHABLE_KEY'],liveCheckoutEnabled:false},null,2)+'\n')
