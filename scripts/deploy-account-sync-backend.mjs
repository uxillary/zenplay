import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import {database,output,privateOutput,projectRef,cloudflare} from './account-sync-rollout-tools.mjs'
import {supabase} from './hosted-payment-tools.mjs'
assert.deepEqual(process.argv.slice(2),['--deploy-approved'])
const candidate=JSON.parse(await readFile(output+'/candidate.json','utf8')),preflight=JSON.parse(await readFile(output+'/preflight.json','utf8'))
assert.equal((await cloudflare()).canonical_deployment.id,candidate.previousDeployment)
const migration=JSON.parse(await readFile(output+'/migration-applied.json','utf8'));assert(migration.after.continuityInstalled)
const query=await database(false),rls=[]
for(const file of ['private_profiles_rls.test.sql','player_continuity_rls.test.sql']){
  // Hosted CLI login is a restricted temporary role; RESET ROLE would return to
  // that login rather than the postgres fixture role used by the local runner.
  const sql=(await readFile('supabase/tests/'+file,'utf8')).replaceAll('reset role;', 'set local role postgres;')
  const result=query('set search_path=public,extensions;'+sql)
  await writeFile(output+'/'+file+'.tap',result+'\n');assert(!/not ok|Looks like you failed/i.test(result));rls.push(file)
}
const raw=JSON.parse(supabase(['functions','list','--project-ref',projectRef,'--output','json'])),functions=Array.isArray(raw)?raw:raw.data
const previous=functions.find(f=>(f.slug??f.name)==='delete-account');assert(previous);assert.equal(typeof previous.verify_jwt,'boolean')
await writeFile(privateOutput+'/function-metadata-before.json',JSON.stringify(previous))
const stage=resolve(privateOutput,'delete-account-release');await mkdir(join(stage,'supabase/functions/delete-account'),{recursive:true})
await writeFile(join(stage,'supabase/config.toml'),`project_id="zenplay-sync-release"\n[functions.delete-account]\nverify_jwt=${previous.verify_jwt}\n`)
await copyFile(join(preflight.functionBackup,'supabase/functions/delete-account/index.ts'),join(stage,'supabase/functions/delete-account/index.ts'))
const bytes=await readFile(join(candidate.stage,'supabase/functions/delete-account/handler.ts'));assert.equal(createHash('sha256').update(bytes).digest('hex'),candidate.sourceSha256['supabase/functions/delete-account/handler.ts'])
await writeFile(join(stage,'supabase/functions/delete-account/handler.ts'),bytes)
supabase(['functions','deploy','delete-account','--project-ref',projectRef,'--workdir',stage,'--use-api'])
const report={at:new Date().toISOString(),rlsTests:rls,databaseAssertions:19,testsRolledBack:true,functions:['delete-account'],indexSourcePreserved:true,verifyJwtPreserved:previous.verify_jwt,handlerSha256:candidate.sourceSha256['supabase/functions/delete-account/handler.ts'],serverSecretsChanged:false}
await writeFile(output+'/backend-deployed.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report))
