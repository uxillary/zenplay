import assert from 'node:assert/strict'
import { readFile, writeFile, copyFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { join, relative, resolve } from 'node:path'
import { productionProject } from './profile-policy-release-tools.mjs'
const output='planning/zenplay-2/evidence/showcase-hosted-20261214',c=JSON.parse(await readFile(output+'/candidate.json','utf8'))
const sha=b=>createHash('sha256').update(b).digest('hex'),p=await productionProject(),root=resolve('.')
assert.equal(p.canonical_deployment.id,c.previousDeployment)
// The preparation step intentionally replaces the old public build flag file.
const flagFile=await readFile(join(c.stage,'.env.production.local'),'utf8');assert.equal(flagFile,'VITE_PUBLIC_SHOWCASES_ENABLED=true\n')
c.sourceSha256['.env.production.local']=sha(flagFile)
for(const [file,hash]of Object.entries(c.sourceSha256))assert.equal(sha(await readFile(join(c.stage,file))),hash,file)
await copyFile('src/app/App.tsx',join(c.stage,'src/app/App.tsx'));c.sourceSha256['src/app/App.tsx']=sha(await readFile('src/app/App.tsx'))
const env={...process.env,...c.buildEnvironment};for(const [key,value]of Object.entries(p.deployment_configs.production.env_vars))if(key.startsWith('VITE_'))env[key]=value.value
env.VITE_PUBLIC_SHOWCASES_ENABLED='true'
const run=async(name,args)=>{const r=spawnSync(process.execPath,args,{cwd:c.stage,env,encoding:'utf8',windowsHide:true,maxBuffer:16*1024*1024});await writeFile(output+'/'+name+'.log',(r.stdout??'')+(r.stderr??''));assert.equal(r.status,0,name+' failed')}
await run('typecheck',[join(root,'node_modules/typescript/bin/tsc'),'-b'])
await run('ssr-build',[join(root,'node_modules/vite/bin/vite.js'),'build','--ssr','src/seo/render.tsx','--outDir','dist-ssr'])
await run('build',[join(root,'node_modules/vite/bin/vite.js'),'build'])
await run('unit',['--test','--experimental-strip-types','src/**/*.test.ts','supabase/functions/**/*.test.ts'])
await run('seo',['scripts/verify-seo-build.mjs'])
const artifacts={};const scan=async dir=>{for(const e of await readdir(dir,{withFileTypes:true})){const f=join(dir,e.name);if(e.isDirectory())await scan(f);else artifacts[relative(join(c.stage,'dist'),f).replaceAll('\\','/')]=sha(await readFile(f))}};await scan(join(c.stage,'dist'))
c.artifactsSha256=artifacts;c.candidateSha256=sha(JSON.stringify({source:c.sourceSha256,artifacts,environment:c.buildEnvironment}));c.explicitUpdateReload=true
await writeFile(output+'/candidate.json',JSON.stringify(c,null,2));console.log(JSON.stringify({candidateSha256:c.candidateSha256,explicitUpdateReload:true}))
