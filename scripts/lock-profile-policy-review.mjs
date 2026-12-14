// Add a client-side review lock to the prepared snapshot, without provider writes.
import assert from 'node:assert/strict'
import {readFile,writeFile,readdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {join,resolve,relative} from 'node:path'
import {productionProject,output} from './profile-policy-release-tools.mjs'
const c=JSON.parse(await readFile(output+'/candidate.json','utf8')),root=resolve('.')
const sha=b=>createHash('sha256').update(b).digest('hex')
assert(!c.reviewCheckoutLocked,'Candidate already locked; do not rebuild it silently')
for(const [file,hash]of Object.entries(c.sourceSha256))assert.equal(sha(await readFile(join(c.stage,file))),hash)
const file='src/stars/useProfileStars.ts',path=join(c.stage,file)
let text=await readFile(path,'utf8')
assert(text.includes('const checkout = async (quantity = 1) => {'))
text=text.replace('const checkout = async (quantity = 1) => {',"const checkout = async (quantity = 1) => {\n    if (import.meta.env.VITE_PROFILE_REVIEW_ONLY === 'true') return")
text=text.replace('checkoutAvailable: snapshot?.starCheckoutAvailable === true',"checkoutAvailable: import.meta.env.VITE_PROFILE_REVIEW_ONLY !== 'true' && snapshot?.starCheckoutAvailable === true")
await writeFile(path,text);c.sourceSha256[file]=sha(text)
const localEnv='VITE_PROFILE_STARS_MODE=live\nVITE_PROFILE_REVIEW_ONLY=true\n'
await writeFile(join(c.stage,'.env.production.local'),localEnv);c.sourceSha256['.env.production.local']=sha(localEnv)
const p=await productionProject();assert.equal(p.canonical_deployment.id,c.previousDeployment,'Production changed; rebuild from its new source')
const env={...process.env,CF_PAGES:'1',CF_PAGES_BRANCH:'main',ZENPLAY_PRODUCTION_BRANCH:'main'}
for(const key of Object.keys(env))if(key.startsWith('VITE_'))delete env[key]
delete env.ZENPLAY_NOINDEX
for(const [key,entry]of Object.entries(p.deployment_configs.production.env_vars))if(key.startsWith('VITE_'))env[key]=entry.value
Object.assign(env,{VITE_PROFILE_STARS_MODE:'live',VITE_PROFILE_REVIEW_ONLY:'true'})
for(const [name,args]of [['typecheck',[join(root,'node_modules/typescript/bin/tsc'),'-b']],['ssr-build',[join(root,'node_modules/vite/bin/vite.js'),'build','--ssr','src/seo/render.tsx','--outDir','dist-ssr']],['build',[join(root,'node_modules/vite/bin/vite.js'),'build']],['seo',['scripts/verify-seo-build.mjs']]]){
 const r=spawnSync(process.execPath,args,{cwd:c.stage,env,windowsHide:true,encoding:'utf8',maxBuffer:16*1024*1024});await writeFile(output+'/'+name+'.log',(r.stdout??'')+(r.stderr??''));assert.equal(r.status,0,name+' failed')
}
const artifacts={};const scan=async dir=>{for(const e of await readdir(dir,{withFileTypes:true})){const file=join(dir,e.name);if(e.isDirectory())await scan(file);else artifacts[relative(join(c.stage,'dist'),file).replaceAll('\\','/')]=sha(await readFile(file))}};await scan(join(c.stage,'dist'))
c.artifactsSha256=artifacts;c.reviewCheckoutLocked=true;c.buildEnvironment={VITE_ACCOUNT_SYNC_ENABLED:'true',VITE_PROFILE_STARS_MODE:'live',VITE_PROFILE_REVIEW_ONLY:'true',publicCheckoutTestModeUnset:true,publicShowcasesEnabled:false}
c.candidateSha256=sha(JSON.stringify({source:c.sourceSha256,artifacts,environment:c.buildEnvironment}))
await writeFile(output+'/candidate.json',JSON.stringify(c,null,2)+'\n')
console.log(JSON.stringify({stage:c.stage,reviewCheckoutLocked:true,candidateSha256:c.candidateSha256,publiclyDeployed:false}))
