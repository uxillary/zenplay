// Read-only provider access; prepares an isolated candidate, never publishes.
import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir, copyFile, readdir, symlink } from 'node:fs/promises'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { join, resolve, dirname, relative } from 'node:path'
import { productionProject, output } from './profile-policy-release-tools.mjs'
assert.equal(process.argv.length,2)
const root=resolve('.'),stage=resolve('.profile-policy-review-'+crypto.randomUUID()+'.local')
const sha=b=>createHash('sha256').update(b).digest('hex')
await mkdir(output,{recursive:true});await mkdir(stage,{recursive:true})
const p=await productionProject(),deployment=p.canonical_deployment
assert.equal(p.production_branch,'main')
const vars=p.deployment_configs.production.env_vars??{}
assert.equal(vars.VITE_ACCOUNT_SYNC_ENABLED?.value,'true','Preserve the existing live account-sync decision')
for(const name of ['VITE_SUPPORT_CHECKOUT_MODE','VITE_PROFILE_STARS_MODE','VITE_PROFILE_STARS_PREVIEW','VITE_PUBLIC_SHOWCASES_ENABLED'])assert(!vars[name]?.value,'Unexpected live feature flag: '+name)
assert(!p.deployment_configs.production.web_analytics_tag&&!p.deployment_configs.production.web_analytics_token)
let recovery
for(const file of await readdir('scripts/backup/recovery')){
 if(!file.endsWith('.json'))continue
 const data=JSON.parse(await readFile('scripts/backup/recovery/'+file,'utf8'))
 if(data.deploymentId===deployment.id){assert(!recovery,'Ambiguous deployed source');recovery={...data,path:'scripts/backup/recovery/'+file}}
}
const trigger=deployment.deployment_trigger
const git=trigger.type==='github:push'&&trigger.metadata.commit_dirty===false?trigger.metadata.commit_hash:null
assert(recovery||/^[a-f0-9]{40}$/.test(git??''),'Current deployed source needs recovery before candidate creation')
const baseCommit=recovery?.baseGitCommit??git
const previousArtifacts={}
for(const file of ['index.html','privacy/index.html','profile-stars/terms/index.html','sw.js']){
 const r=await fetch('https://playadfree.games/'+(file==='index.html'?'':file),{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(20000)});assert(r.ok)
 previousArtifacts[file]=sha(Buffer.from(await r.arrayBuffer()))
 if(recovery?.artifactsSha256[file])assert.equal(previousArtifacts[file],recovery.artifactsSha256[file],'Live artifact differs from recovery: '+file)
}
const archive=join(stage,'base.tar');execFileSync('git',['archive','--format=tar','--output='+archive,baseCommit],{windowsHide:true});execFileSync('tar',['-xf',archive,'-C',stage],{windowsHide:true})
const sourceSha256={}
if(recovery)for(const [file,entry]of Object.entries(recovery.files)){
 assert(!file.includes('..'));const bytes=Buffer.from(entry.base64,'base64');assert.equal(sha(bytes),entry.sha256)
 await mkdir(dirname(join(stage,file)),{recursive:true});await writeFile(join(stage,file),bytes);sourceSha256[file]=sha(bytes)
}
await symlink(join(root,'node_modules'),join(stage,'node_modules'),'junction')
const copied=[]
const copy=async file=>{await mkdir(dirname(join(stage,file)),{recursive:true});await copyFile(file,join(stage,file));sourceSha256[file]=sha(await readFile(file));copied.push(file)}
const copyTree=async directory=>{for(const entry of await readdir(directory,{withFileTypes:true})){const file=join(directory,entry.name);if(entry.isDirectory())await copyTree(file);else await copy(file.replaceAll('\\','/'))}}
await copyTree('src/stars')
const hosted=JSON.parse(await readFile('planning/zenplay-2/evidence/star-sales-preparation-20261214/rollout-candidate.json','utf8'))
for(const [file,hash]of Object.entries(hosted.sourceSha256)){
 if(!file.startsWith('supabase/functions/'))continue
 const bytes=await readFile(join(hosted.snapshot,file));assert.equal(sha(bytes),hash)
 await mkdir(dirname(join(stage,file)),{recursive:true});await writeFile(join(stage,file),bytes);sourceSha256[file]=hash
}
for(const file of ['src/commerce/browser.ts','src/commerce/liveBrowser.ts','src/commerce/profileAppearance.ts','src/commerce/catalogue.ts','src/components/ProfileAppearance.tsx','src/components/profile-appearance.css','src/components/profile-page.css','supabase/functions/_shared/profileStars.ts','supabase/functions/_shared/profileStarTerms.ts','supabase/functions/_shared/profileStarReadiness.ts'])await copy(file)
// Use the private Profile composition before the unrelated public-showcase draft.
const profile=execFileSync('git',['show','HEAD:src/components/ProfilePanel.tsx'],{encoding:'utf8',windowsHide:true})
assert(!profile.includes('ShowcaseControls'));await writeFile(join(stage,'src/components/ProfilePanel.tsx'),profile)
sourceSha256['src/components/ProfilePanel.tsx']=sha(profile)
const patch=async(file,old,next)=>{const path=join(stage,file),text=await readFile(path,'utf8');assert.equal(text.split(old).length,2,'Unexpected deployed source: '+file);await writeFile(path,text.replace(old,next));sourceSha256[file]=sha(await readFile(path))}
const app=await readFile(join(stage,'src/app/App.tsx'),'utf8')
if(!app.includes("import { HomeStar }")){
 await patch('src/app/App.tsx',"import { audio, installAudioLifecycle }", "import { HomeStar } from '../stars/HomeStar'\nimport { audio, installAudioLifecycle }")
 await patch('src/app/App.tsx','<HomePage continueAvailability=',"<HomePage profileEntry={<HomeStar onOpen={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); navigateTo('profile') } }} />} continueAvailability=")
}
// Candidate-only public browser flag selects live reads; server switches stay OFF.
await writeFile(join(stage,'.env.production.local'),'VITE_PROFILE_STARS_MODE=live\n')
const env={...process.env,CF_PAGES:'1',CF_PAGES_BRANCH:'main',ZENPLAY_PRODUCTION_BRANCH:'main'}
for(const key of Object.keys(env))if(key.startsWith('VITE_'))delete env[key]
delete env.ZENPLAY_NOINDEX
for(const [name,entry]of Object.entries(vars))if(name.startsWith('VITE_'))env[name]=entry.value
env.VITE_PROFILE_STARS_MODE='live'
assert.equal(env.VITE_SUPABASE_URL,'https://lwdgvjyodnzmfcdrpsbl.supabase.co');assert(env.VITE_SUPABASE_PUBLISHABLE_KEY)
const run=(name,args)=>{const r=spawnSync(process.execPath,args,{cwd:stage,env,windowsHide:true,encoding:'utf8',maxBuffer:16*1024*1024});return writeFile(join(output,name+'.log'),(r.stdout??'')+(r.stderr??'')).then(()=>{assert.equal(r.status,0,name+' failed; see evidence log')})}
const candidate={at:new Date().toISOString(),stage,previousDeployment:deployment.id,baseCommit,recoveryPath:recovery?.path??null,previousArtifacts,sourceSha256,copied,changes:['Private Profile/star collection','Home signature integration','v2 payment policy'],liveReads:true,liveCheckoutEnabled:false,accountSyncPreserved:true,publicShowcasesEnabled:false,analyticsDisabled:true,deployed:false,publicPreviewDeployed:false}
await writeFile(join(output,'candidate.json'),JSON.stringify(candidate,null,2)+'\n')
console.log('Prepared isolated source; checking candidate')
await run('typecheck',[join(root,'node_modules/typescript/bin/tsc'),'-b'])
await run('ssr-build',[join(root,'node_modules/vite/bin/vite.js'),'build','--ssr','src/seo/render.tsx','--outDir','dist-ssr'])
await run('build',[join(root,'node_modules/vite/bin/vite.js'),'build'])
await run('seo',['scripts/verify-seo-build.mjs'])
await run('unit',['--test','--experimental-strip-types','src/**/*.test.ts','supabase/functions/**/*.test.ts'])
const policy=await readFile(join(stage,'dist/profile-stars/terms/index.html'),'utf8')
assert(policy.includes('£2–£50'));assert(policy.includes('Live checkout is disabled'))
const allHashes={};const scan=async dir=>{for(const e of await readdir(dir,{withFileTypes:true})){const path=join(dir,e.name);if(e.isDirectory())await scan(path);else allHashes[relative(join(stage,'dist'),path).replaceAll('\\','/')]=sha(await readFile(path))}};await scan(join(stage,'dist'))
candidate.artifactsSha256=allHashes;candidate.buildPassed=true
await writeFile(join(output,'candidate.json'),JSON.stringify(candidate,null,2)+'\n')
console.log(JSON.stringify({stage,previousDeployment:deployment.id,buildPassed:true,sourceFiles:Object.keys(sourceSha256).length,artifacts:Object.keys(allHashes).length}))
