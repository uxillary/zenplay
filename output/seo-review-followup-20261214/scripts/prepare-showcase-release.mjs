import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir, copyFile, readdir, symlink } from 'node:fs/promises'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { resolve, join, dirname, relative } from 'node:path'
import { productionProject } from './profile-policy-release-tools.mjs'
const output='planning/zenplay-2/evidence/showcase-hosted-20261214'
await mkdir(output,{recursive:true})
const root=resolve('.'),stage=resolve('.showcase-release-'+crypto.randomUUID()+'.local'),sha=b=>createHash('sha256').update(b).digest('hex')
const p=await productionProject(),recovery=JSON.parse(await readFile('scripts/backup/recovery/deployed-profile-policy-20261214.json','utf8'))
assert.equal(p.canonical_deployment.id,recovery.deploymentId,'Latest production source must be preserved')
assert.equal(p.deployment_configs.production.env_vars.VITE_PROFILE_REVIEW_ONLY?.value,'true')
await mkdir(stage,{recursive:true})
execFileSync('git',['archive','--format=tar','--output='+join(stage,'base.tar'),recovery.baseGitCommit],{windowsHide:true})
execFileSync('tar',['-xf',join(stage,'base.tar'),'-C',stage],{windowsHide:true})
const sourceSha256={}
for(const [file,entry]of Object.entries(recovery.files)){const bytes=Buffer.from(entry.base64,'base64');assert.equal(sha(bytes),entry.sha256);await mkdir(dirname(join(stage,file)),{recursive:true});await writeFile(join(stage,file),bytes);sourceSha256[file]=entry.sha256}
await symlink(join(root,'node_modules'),join(stage,'node_modules'),'junction')
const copy=async file=>{await mkdir(dirname(join(stage,file)),{recursive:true});await copyFile(file,join(stage,file));sourceSha256[file]=sha(await readFile(file))}
const copyTree=async dir=>{for(const f of await readdir(dir,{withFileTypes:true})){const path=dir+'/'+f.name;if(f.isDirectory())await copyTree(path);else await copy(path)}}
await copyTree('src/profile');await copyTree('supabase/functions/profile-showcase')
for(const file of ['src/app/App.tsx','src/app/navigation.ts','src/components/ProfilePanel.tsx','src/components/RoomIcon.tsx','src/components/UtilityNavigation.tsx','src/components/SettingsPanel.tsx','src/components/LocalDataPanel.tsx','src/components/AudioControls.tsx','src/components/InstallHelp.tsx','src/main.tsx','src/styles/settings-refresh.css','src/privacy/PrivacyPage.tsx','src/seo/publicContent.ts','src/seo/render.test.ts','scripts/verify-seo-browser.mjs'])await copy(file)
// Keep the deployed star studio and its client-side purchase lock verbatim.
const starHook=await readFile(join(stage,'src/stars/useProfileStars.ts'),'utf8')
assert(starHook.includes("VITE_PROFILE_REVIEW_ONLY === 'true'"));assert(starHook.includes('StorageEvent'))
const baselineAppearance=await readFile(join(stage,'src/components/ProfileAppearance.tsx'),'utf8');assert(baselineAppearance.includes('hideIdentity'))
assert.equal(sha(await readFile(join(stage,'src/profile/collection.ts'))),JSON.parse(await readFile('planning/zenplay-2/evidence/profile-hub-20261214/backend-candidate/manifest.json','utf8')).find(f=>f.path==='src/profile/collection.ts').sha256)
const env={...process.env,CF_PAGES:'1',CF_PAGES_BRANCH:'main',ZENPLAY_PRODUCTION_BRANCH:'main'}
for(const name of Object.keys(env))if(name.startsWith('VITE_'))delete env[name]
delete env.ZENPLAY_NOINDEX
for(const [name,value]of Object.entries(p.deployment_configs.production.env_vars))if(name.startsWith('VITE_'))env[name]=value.value
env.VITE_PUBLIC_SHOWCASES_ENABLED='true'
assert.equal(env.VITE_ACCOUNT_SYNC_ENABLED,'true');assert.equal(env.VITE_PROFILE_REVIEW_ONLY,'true');assert.equal(env.VITE_PROFILE_STARS_MODE,'live')
assert(!env.VITE_SUPPORT_CHECKOUT_MODE&&!env.VITE_ZENPLAY_LIVE_CHECKOUT)
await writeFile(join(stage,'.env.production.local'),'VITE_PUBLIC_SHOWCASES_ENABLED=true\n')
sourceSha256['.env.production.local']=sha(await readFile(join(stage,'.env.production.local')))
const run=async(name,args)=>{const r=spawnSync(process.execPath,args,{cwd:stage,env,windowsHide:true,encoding:'utf8',maxBuffer:16*1024*1024});await writeFile(join(output,name+'.log'),(r.stdout??'')+(r.stderr??''));assert.equal(r.status,0,name+' failed; see evidence')}
const candidate={stage,previousDeployment:p.canonical_deployment.id,baseCommit:recovery.baseGitCommit,sourceSha256,buildEnvironment:{CF_PAGES:'1',CF_PAGES_BRANCH:'main',ZENPLAY_PRODUCTION_BRANCH:'main',VITE_ACCOUNT_SYNC_ENABLED:'true',VITE_PROFILE_STARS_MODE:'live',VITE_PROFILE_REVIEW_ONLY:'true',VITE_PUBLIC_SHOWCASES_ENABLED:'true'},checkoutLocked:true,deployed:false}
await writeFile(output+'/candidate.json',JSON.stringify(candidate,null,2))
console.log('Isolated candidate prepared over current published source')
await run('typecheck',[join(root,'node_modules/typescript/bin/tsc'),'-b'])
await run('ssr-build',[join(root,'node_modules/vite/bin/vite.js'),'build','--ssr','src/seo/render.tsx','--outDir','dist-ssr'])
await run('build',[join(root,'node_modules/vite/bin/vite.js'),'build'])
await run('unit',['--test','--experimental-strip-types','src/**/*.test.ts','supabase/functions/**/*.test.ts'])
await run('seo',['scripts/verify-seo-build.mjs'])
const artifacts={};const scan=async dir=>{for(const f of await readdir(dir,{withFileTypes:true})){const path=join(dir,f.name);if(f.isDirectory())await scan(path);else artifacts[relative(join(stage,'dist'),path).replaceAll('\\','/')]=sha(await readFile(path))}};await scan(join(stage,'dist'))
candidate.artifactsSha256=artifacts;candidate.buildPassed=true;candidate.candidateSha256=sha(JSON.stringify({source:sourceSha256,artifacts,environment:candidate.buildEnvironment}))
await writeFile(output+'/candidate.json',JSON.stringify(candidate,null,2));console.log(JSON.stringify({stage,sourceFiles:Object.keys(sourceSha256).length,artifacts:Object.keys(artifacts).length,candidateSha256:candidate.candidateSha256}))
