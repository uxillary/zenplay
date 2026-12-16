// Serve only the immutable built candidate. No seeded accounts or secret keys.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {networkInterfaces} from 'node:os'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {preview} from 'vite'
import {output} from './profile-policy-release-tools.mjs'
const c=JSON.parse(await readFile(output+'/candidate.json','utf8'))
assert(c.buildPassed&&c.reviewCheckoutLocked)
for(const [file,hash]of Object.entries(c.artifactsSha256))assert.equal(createHash('sha256').update(await readFile(join(c.stage,'dist',file))).digest('hex'),hash)
const server=await preview({root:c.stage,configFile:join(c.stage,'vite.config.ts'),preview:{host:'0.0.0.0',port:5173,strictPort:true}})
const lan=Object.values(networkInterfaces()).flat().filter(x=>x&&x.family==='IPv4'&&!x.internal&&!x.address.startsWith('169.254.')).map(x=>'http://'+x.address+':5173')
const info={at:new Date().toISOString(),pid:process.pid,origin:'http://localhost:5173',lan,candidateSha256:c.candidateSha256,readOnlyReview:true,secretKeysOrSeededAccounts:false,publiclyDeployed:false}
await writeFile(output+'/preview.json',JSON.stringify(info,null,2)+'\n')
console.log(JSON.stringify(info))
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{await server.close();process.exit(0)})
