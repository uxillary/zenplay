// Prepare immutable reader sources by default. Deployment requires exact approval.
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile,cp,readdir} from 'node:fs/promises'
import {resolve,join,relative} from 'node:path'
import {createHash} from 'node:crypto'
import {privateDirectory,supabase,target} from './hosted-payment-tools.mjs'
const evidence='planning/zenplay-2/evidence/star-confirmation-20261214/',path=evidence+'reader-candidate.json'
const functions=['read-commerce','read-profile-commerce']
const sha=x=>createHash('sha256').update(x).digest('hex')
const snapshotHashes=async root=>{const hashes={};const scan=async dir=>{for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())await scan(p);else hashes[relative(root,p).replaceAll('\\','/')]=sha(await readFile(p))}};await scan(join(root,'supabase'));return hashes}
const args=process.argv.slice(2);assert(args.length<=1)
if(!args.length){
 const root=resolve(privateDirectory,'star-confirmation-readers-'+crypto.randomUUID())
 await mkdir(join(root,'supabase/functions'),{recursive:true});await writeFile(join(root,'supabase/config.toml'),'project_id = "zenplay-confirmation-readers"\n')
 for(const name of [...functions,'_shared'])await cp(join('supabase/functions',name),join(root,'supabase/functions',name),{recursive:true})
 const sourceSha256=await snapshotHashes(root),snapshotSha256=sha(JSON.stringify(sourceSha256))
 const manifest={at:new Date().toISOString(),root,functions,sourceSha256,snapshotSha256,deploysOnlyReaders:true,liveCheckoutEnabled:false,paidServicesAdded:false}
 await writeFile(path,JSON.stringify(manifest,null,2)+'\n');console.log(JSON.stringify({...manifest,sourceSha256:'recorded in evidence'}))
}else{
 const manifest=JSON.parse(await readFile(path,'utf8'));assert.equal(args[0],'--deploy-approved='+manifest.snapshotSha256);assert.equal(sha(JSON.stringify(await snapshotHashes(manifest.root))),manifest.snapshotSha256)
 const applied=JSON.parse(await readFile(evidence+'migration-applied.json','utf8'));assert(applied.after.installed);assert.equal(applied.sha256,sha(await readFile('supabase/migrations/20261214100000_profile_star_confirmations.sql','utf8')))
 for(const name of functions)supabase(['functions','deploy',name,'--project-ref',target.supabaseProjectRef,'--workdir',manifest.root,'--use-api'])
 await writeFile(evidence+'readers-deployed.json',JSON.stringify({at:new Date().toISOString(),snapshotSha256:manifest.snapshotSha256,functions,liveCheckoutEnabled:false,serverSecretsChanged:false,paidServicesAdded:false},null,2)+'\n')
 console.log('PASS approved confirmation readers deployed; no secrets or checkout controls changed')
}
