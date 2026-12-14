// Publishes only the explicitly approved immutable policy/privacy candidate.
import assert from 'node:assert/strict'
import {readFile,writeFile,readdir} from 'node:fs/promises'
import {join,relative} from 'node:path'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
assert.deepEqual(process.argv.slice(2),['--publish-approved'])
const output='planning/zenplay-2/evidence/star-confirmation-20261214/',candidate=JSON.parse(await readFile(output+'policy-candidate.json','utf8'))
const sha=x=>createHash('sha256').update(x).digest('hex')
for(const [name,expected]of Object.entries(candidate.sourceSha256))assert.equal(sha(await readFile(join(candidate.stage,name))),expected,name)
assert.equal(candidate.publicCheckoutModeUnset,true);assert.equal(candidate.onlyPrivacyAndPolicy,true)
const applied=JSON.parse(await readFile(output+'migration-applied.json','utf8'));assert(applied.after.installed)
const readers=JSON.parse(await readFile(output+'readers-deployed.json','utf8'));assert.deepEqual(readers.functions,['read-commerce','read-profile-commerce'])
const verification=JSON.parse(await readFile(output+'hosted-confirmations.json','utf8'));assert.equal(verification.after.livePayments,0);assert.deepEqual(verification.after.global,{checkout_enabled:false,policies_ready:false,contract_delivery_ready:false})
const config=await readFile(join(process.env.APPDATA,'xdg.config/.wrangler/config/default.toml'),'utf8'),token=config.match(/^oauth_token\s*=\s*"([^"]+)"/m)?.[1];assert(token)
const response=await fetch('https://api.cloudflare.com/client/v4/accounts/09ac9e23a76d7b3e7290b630f2e90055/pages/projects/zenplay',{headers:{Authorization:`Bearer ${token}`}}),data=await response.json();assert(response.ok&&data.success)
const project=data.result;assert.equal(project.canonical_deployment.id,candidate.previousDeployment,'Public release changed; preserve the new baseline')
for(const name of ['VITE_SUPPORT_CHECKOUT_MODE','VITE_PROFILE_STARS_PREVIEW','VITE_PROFILE_STARS_MODE','VITE_ZENPLAY_LIVE_CHECKOUT'])assert(!project.deployment_configs.production.env_vars[name]?.value)
assert(!project.deployment_configs.production.web_analytics_tag&&!project.deployment_configs.production.web_analytics_token)
const artifactsSha256={},dist=join(candidate.stage,'dist')
const walk=async dir=>{for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())await walk(p);else artifactsSha256[relative(dist,p).replaceAll('\\','/')]=sha(await readFile(p))}};await walk(dist)
await writeFile(output+'policy-artifacts.json',JSON.stringify(artifactsSha256,null,2)+'\n')
const cli='C:/Users/trigg/AppData/Local/npm-cache/_npx/5b1755f15b6fdad9/node_modules/wrangler/bin/wrangler.js'
const result=spawnSync(process.execPath,[cli,'pages','deploy',dist,'--project-name','zenplay','--branch','main','--commit-hash',candidate.baseCommit,'--commit-dirty=true','--commit-message','Publish approved profile-star payment policy and privacy notice'],{windowsHide:true,encoding:'utf8',env:{...process.env,CLOUDFLARE_ACCOUNT_ID:'09ac9e23a76d7b3e7290b630f2e90055',WRANGLER_SEND_METRICS:'false'},maxBuffer:10*1024*1024})
await writeFile(output+'policy-deploy.log',(result.stdout??'')+(result.stderr??''));assert.equal(result.status,0,'Policy upload failed; see deploy log')
const urls=[...(result.stdout??'').matchAll(/https:\/\/([a-z0-9]+)\.zenplay\.pages\.dev/g)];assert(urls.length)
const report={at:new Date().toISOString(),deploymentUrl:urls.at(-1)[0],deploymentPrefix:urls.at(-1)[1],previousDeployment:candidate.previousDeployment,baseCommit:candidate.baseCommit,artifactFiles:Object.keys(artifactsSha256).length,onlyPrivacyAndPolicy:true,liveCheckoutEnabled:false,paidServicesAdded:false}
await writeFile(output+'policy-published.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report))
