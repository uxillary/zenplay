// Rebuild the exact deployed source with only approved ZP09 release changes.
import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir, copyFile, symlink } from 'node:fs/promises'
import { join, resolve, dirname } from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import { execFileSync, spawnSync } from 'node:child_process'
import { cloudflare, output } from './account-sync-rollout-tools.mjs'
const root=resolve('.'), stage=resolve('.zp09-release-'+randomUUID()+'.local')
const preflight=JSON.parse(await readFile(output+'/preflight.json','utf8'))
const recovery=JSON.parse(await readFile(preflight.recoveryPath,'utf8')), project=await cloudflare()
assert.equal(project.canonical_deployment.id,preflight.deploymentId)
const sha=b=>createHash('sha256').update(b).digest('hex')
await mkdir(stage,{recursive:true})
const archive=join(stage,'base.tar');execFileSync('git',['archive','--format=tar','--output='+archive,recovery.baseGitCommit],{windowsHide:true});execFileSync('tar',['-xf',archive,'-C',stage],{windowsHide:true})
const sourceSha256={}
for(const [name,entry]of Object.entries(recovery.files)){assert(!name.includes('..'));const b=Buffer.from(entry.base64,'base64');assert.equal(sha(b),entry.sha256);await mkdir(dirname(join(stage,name)),{recursive:true});await writeFile(join(stage,name),b);sourceSha256[name]=sha(b)}
await symlink(join(root,'node_modules'),join(stage,'node_modules'),'junction')
for(const name of ['src/sync/availability.ts','src/sync/availability.test.ts','src/sync/browser.ts','supabase/functions/delete-account/handler.ts','supabase/functions/delete-account/handler.test.ts']){await copyFile(name,join(stage,name));sourceSha256[name]=sha(await readFile(name))}
const change=async(name,old,next)=>{const path=join(stage,name),text=await readFile(path,'utf8');assert.equal(text.split(old).length,2,'Unexpected published source: '+name);await writeFile(path,text.replace(old,next));sourceSha256[name]=sha(await readFile(path))}
await change('src/vite-env.d.ts','  readonly VITE_ACCOUNT_PREVIEW?: boolean','  readonly VITE_ACCOUNT_SYNC_ENABLED?: string\n  readonly VITE_ACCOUNT_PREVIEW?: boolean')
await change('src/privacy/PrivacyPage.tsx','Ordinary gameplay does not upload these records to us.','Guest gameplay does not upload these records to us. If you choose to connect progress in Profile, the supported records described below are synchronised with your account.')
await change('src/privacy/PrivacyPage.tsx','An account does not back it up. An export is a private copy you control; it is not a promise of automatic import or cross-device restoration.','Connected progress can continue on another signed-in device after a successful sync. Check the last saved time in Profile; offline changes stay on this device until synchronised. An export is a private copy you control, without an automatic import promise.')
await change('src/privacy/PrivacyPage.tsx','Signing in does not upload your game saves or playing record: cloud-save sync is unavailable in this release.','Signing in alone does not connect progress. Choose Connect this progress to synchronise supported ordinary and Daily saves, Daily completions, achievements, progression, earned cosmetics, favourites, supported appearance/audio choices and genuine play statistics. Conflicting saves require your choice and both alternatives are retained. Earned ownership records are not proof of purchase; commercial entitlements are separate. Shared devices use separate account workspaces. Signing out stops sync and leaves local play available.')
await change('src/privacy/PrivacyPage.tsx','Account deletion removes active account/profile records;','Account deletion removes active account/profile and synchronised progress records;')
// Apply the same scoped wording locally without copying unrelated policy drafts.
await copyFile(join(stage,'src/privacy/PrivacyPage.tsx'),join(root,'node_modules/.cache/zp09-rollout-private/PrivacyPage-release.tsx'))
const env={...process.env,CF_PAGES:'1',CF_PAGES_BRANCH:'main',ZENPLAY_PRODUCTION_BRANCH:'main'}
for(const name of Object.keys(env))if(name.startsWith('VITE_'))delete env[name]
delete env.ZENPLAY_NOINDEX
for(const [name,entry]of Object.entries(project.deployment_configs.production.env_vars))if(name.startsWith('VITE_'))env[name]=entry.value
env.VITE_ACCOUNT_SYNC_ENABLED='true'
const run=args=>{const r=spawnSync(process.execPath,args,{cwd:stage,env,windowsHide:true,encoding:'utf8',maxBuffer:12*1024*1024});if(r.status!==0){writeFile(output+'/candidate-failure.log',(r.stdout??'')+(r.stderr??'')).catch(()=>{});console.error((r.stdout??'').slice(-2000),(r.stderr??'').slice(-2000));throw Error('Candidate check failed: '+args[0])}return r.stdout}
run([join(root,'node_modules/typescript/bin/tsc'),'-b'])
run([join(root,'node_modules/vite/bin/vite.js'),'build','--ssr','src/seo/render.tsx','--outDir','dist-ssr'])
run([join(root,'node_modules/vite/bin/vite.js'),'build'])
run(['scripts/verify-seo-build.mjs'])
const tests=run(['--test','--experimental-strip-types','src/**/*.test.ts','supabase/functions/**/*.test.ts'])
await writeFile(output+'/candidate-tests.log',tests)
assert((await readFile(join(stage,'dist/privacy/index.html'),'utf8')).includes('Signing in alone does not connect progress.'))
assert((await readFile(join(stage,'dist/robots.txt'),'utf8')).includes('Allow: /'))
const manifest={at:new Date().toISOString(),stage,previousDeployment:preflight.deploymentId,baseCommit:recovery.baseGitCommit,sourceSha256,releaseFlag:'VITE_ACCOUNT_SYNC_ENABLED=true',checks:['TypeScript','SSR and production build','SEO','Full candidate unit tests'],liveCheckoutEnabled:false,analyticsDisabled:true,deployed:false}
await writeFile(output+'/candidate.json',JSON.stringify(manifest,null,2)+'\n');console.log(JSON.stringify({...manifest,sourceSha256:Object.keys(sourceSha256)}))
