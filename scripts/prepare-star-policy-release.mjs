// Prepare only payment policy/privacy over the verified deployed free source.
// Never deploys, changes provider settings, or copies unrelated local drafts.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync,spawnSync} from 'node:child_process'
import {readFile,writeFile,mkdir,copyFile,symlink} from 'node:fs/promises'
import {join,resolve,dirname} from 'node:path'
const root=resolve('.'),output=resolve('planning/zenplay-2/evidence/star-confirmation-20261214'),stage=resolve('node_modules/.tmp/star-policy-release-'+crypto.randomUUID())
const sha=b=>createHash('sha256').update(b).digest('hex')
const recovery=JSON.parse(await readFile('scripts/backup/recovery/deployed-free-release.json','utf8'))
const config=await readFile(join(process.env.APPDATA,'xdg.config','.wrangler','config','default.toml'),'utf8'),token=config.match(/^oauth_token\s*=\s*"([^"]+)"/m)?.[1];assert(token)
const response=await fetch('https://api.cloudflare.com/client/v4/accounts/09ac9e23a76d7b3e7290b630f2e90055/pages/projects/zenplay',{headers:{Authorization:`Bearer ${token}`}})
const result=await response.json();assert(response.ok&&result.success);const project=result.result
const deployment=project.canonical_deployment,trigger=deployment.deployment_trigger
const gitBaseline=trigger.type==='github:push'&&trigger.metadata.commit_dirty===false?trigger.metadata.commit_hash:null
assert(deployment.id===recovery.deploymentId||/^[a-f0-9]{40}$/.test(gitBaseline??''),'Need recoverable deployed source')
const baseCommit=gitBaseline??recovery.baseGitCommit
assert.equal(project.production_branch,'main');const vars=project.deployment_configs.production.env_vars
for(const name of ['VITE_SUPPORT_CHECKOUT_MODE','VITE_PROFILE_STARS_PREVIEW','VITE_PROFILE_STARS_MODE','VITE_ZENPLAY_LIVE_CHECKOUT'])assert(!vars[name]?.value,'Unexpected public payment mode')
assert(!project.deployment_configs.production.web_analytics_tag&&!project.deployment_configs.production.web_analytics_token)
const previousArtifactSha256={}
for(const name of ['index.html','privacy/index.html','sw.js']){const r=await fetch('https://playadfree.games/'+(name==='index.html'?'':name),{headers:{'Cache-Control':'no-cache'}});assert(r.ok);previousArtifactSha256[name]=sha(Buffer.from(await r.arrayBuffer()));if(!gitBaseline)assert.equal(previousArtifactSha256[name],recovery.artifactsSha256[name],name+' differs from recovered production')}
await mkdir(stage,{recursive:true});await mkdir(output,{recursive:true})
const archive=join(stage,'base.tar');execFileSync('git',['archive','--format=tar','--output='+archive,baseCommit],{windowsHide:true});execFileSync('tar',['-xf',archive,'-C',stage],{windowsHide:true})
if(!gitBaseline)for(const [name,entry] of Object.entries(recovery.files)){assert(!name.includes('..'));const bytes=Buffer.from(entry.base64,'base64');assert.equal(sha(bytes),entry.sha256);await mkdir(dirname(join(stage,name)),{recursive:true});await writeFile(join(stage,name),bytes)}
await symlink(join(root,'node_modules'),join(stage,'node_modules'),'junction')
const copied=['src/privacy/PrivacyPage.tsx','src/stars/ProfileStarPolicyPage.tsx','src/stars/orderDocuments.ts','src/stars/orderTypes.ts','supabase/functions/_shared/profileStarTerms.ts']
const hashes={}
for(const file of copied){await mkdir(dirname(join(stage,file)),{recursive:true});await copyFile(file,join(stage,file));hashes[file]=sha(await readFile(file))}
const change=async(file,old,next)=>{const p=join(stage,file),s=await readFile(p,'utf8');assert.equal(s.split(old).length,2,'Expected exact baseline match: '+file);await writeFile(p,s.replace(old,next));hashes[file]=sha(await readFile(p))}
for(const file of ['src/app/App.tsx','src/seo/PublicShell.tsx'])await change(file,"import { PrivacyPage } from '../privacy/PrivacyPage'","import { PrivacyPage } from '../privacy/PrivacyPage'\nimport { ProfileStarPolicyPage } from '../stars/ProfileStarPolicyPage'")
await change('src/app/App.tsx',"{screen === 'privacy' ? <PrivacyPage /> : null}","{screen === 'privacy' ? <PrivacyPage /> : null}\n        {screen === 'star-policy' ? <ProfileStarPolicyPage /> : null}")
await change('src/seo/PublicShell.tsx',"{navigation.screen === 'privacy' ? <PrivacyPage /> :", "{navigation.screen === 'star-policy' ? <ProfileStarPolicyPage /> : navigation.screen === 'privacy' ? <PrivacyPage /> :")
await change('src/app/navigation.ts',"| 'privacy' | 'not-found'","| 'privacy' | 'star-policy' | 'not-found'")
await change('src/app/navigation.ts',"    || navigation.screen === 'privacy'","    || navigation.screen === 'privacy'\n    || navigation.screen === 'star-policy'")
const route="  { screen: 'star-policy', path: '/profile-stars/terms/', heading: 'Profile-star payment policy', description: 'The £2 profile-star purchase terms, refunds, support, payment privacy and full confirmation. Live checkout remains disabled.' },\n"
await change('src/app/navigation.ts',"  { screen: 'privacy',",route+"  { screen: 'privacy',")
// Copy only test expectations for the one extra private utility route.
for(const file of ['scripts/seoCases.mjs','scripts/verify-seo-build.mjs','src/seo/discovery.ts','src/seo/discovery.test.ts']){await copyFile(file,join(stage,file));hashes[file]=sha(await readFile(file))}
const env={...process.env,CF_PAGES:'1',CF_PAGES_BRANCH:'main',ZENPLAY_PRODUCTION_BRANCH:'main'}
for(const name of Object.keys(env))if(name.startsWith('VITE_'))delete env[name]
delete env.ZENPLAY_NOINDEX
for(const [name,entry]of Object.entries(vars))if(name.startsWith('VITE_'))env[name]=entry.value
assert.equal(env.VITE_SUPABASE_URL,'https://lwdgvjyodnzmfcdrpsbl.supabase.co');assert(env.VITE_SUPABASE_PUBLISHABLE_KEY)
const run=args=>{const r=spawnSync(process.execPath,args,{cwd:stage,env,windowsHide:true,encoding:'utf8',maxBuffer:10*1024*1024});if(r.status!==0){process.stdout.write((r.stdout??'').slice(-1800));process.stderr.write((r.stderr??'').slice(-1800));throw Error('Candidate check failed: '+args[0])}}
run([join(root,'node_modules/typescript/bin/tsc'),'-b']);run([join(root,'node_modules/vite/bin/vite.js'),'build','--ssr','src/seo/render.tsx','--outDir','dist-ssr']);run([join(root,'node_modules/vite/bin/vite.js'),'build']);run(['scripts/verify-seo-build.mjs'])
const html=await readFile(join(stage,'dist/profile-stars/terms/index.html'),'utf8');assert(html.includes('Live checkout is disabled'));assert(html.includes('support@adamj.link'));assert(html.includes('noindex,follow'))
assert((await readFile(join(stage,'dist/robots.txt'),'utf8')).includes('Allow: /'))
const manifest={at:new Date().toISOString(),stage,previousDeployment:deployment.id,baseCommit,previousArtifactSha256,sourceSha256:hashes,publicCheckoutModeUnset:true,liveCheckoutEnabled:false,cloudSyncReleased:false,analyticsDisabled:true,publicIndexingPreserved:true,onlyPrivacyAndPolicy:true,deployed:false,paidServicesAdded:false}
await writeFile(join(output,'policy-candidate.json'),JSON.stringify(manifest,null,2)+'\n');console.log(JSON.stringify(manifest))
