// Capture the exact approved deployed delta for existing encrypted backups.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
const evidence='planning/zenplay-2/evidence/star-confirmation-20261214/'
const candidate=JSON.parse(await readFile(evidence+'policy-candidate.json','utf8')),verified=JSON.parse(await readFile(evidence+'public-verification.json','utf8'))
assert.equal(verified.liveCheckoutEnabled,false);assert(verified.checks.length>=2)
const files={}
for(const [name,expected]of Object.entries(candidate.sourceSha256)){
 assert(!name.includes('..'));const bytes=await readFile(join(candidate.stage,name)),sha256=createHash('sha256').update(bytes).digest('hex');assert.equal(sha256,expected)
 assert(!/(?:sk|rk)_(?:live|test)_[a-zA-Z0-9]{16,}/.test(bytes.toString('utf8')))
 files[name]={sha256,base64:bytes.toString('base64')}
}
const snapshot={format:'zenplay-deployed-source-delta',version:1,capturedAt:new Date().toISOString(),deploymentId:verified.deploymentId,baseGitCommit:candidate.baseCommit,files,artifactsSha256:JSON.parse(await readFile(evidence+'policy-artifacts.json','utf8')),buildEnvironment:{CF_PAGES:'1',CF_PAGES_BRANCH:'main',ZENPLAY_PRODUCTION_BRANCH:'main'},requiredPublicBrowserVariableNames:['VITE_SUPABASE_URL','VITE_SUPABASE_PUBLISHABLE_KEY'],liveCheckoutEnabled:false,recovery:'Restore baseGitCommit, overlay these hash-checked files, use locked dependencies and existing/reissued public browser account configuration. No live checkout flag. Restore hosted database/service settings through the separate guarded recovery runbook; this source snapshot contains no provider secrets.'}
const path='scripts/backup/recovery/deployed-policy-release-20261214.json',bytes=Buffer.from(JSON.stringify(snapshot,null,2)+'\n');await writeFile(path,bytes)
const report={at:snapshot.capturedAt,deploymentId:snapshot.deploymentId,baseGitCommit:snapshot.baseGitCommit,path,sha256:createHash('sha256').update(bytes).digest('hex'),files:Object.keys(files).length,credentialValuesIncluded:false,includedInExistingEncryptedBackup:true,historicalRecoverySnapshotPreserved:true}
await writeFile(evidence+'release-source-recovery.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report))
