import { spawn } from 'node:child_process'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
const output=new URL('../planning/zenplay-2/evidence/zp09/',import.meta.url)
await mkdir(output,{recursive:true})
let results=[]
if(process.argv.includes('--resume'))try{results=JSON.parse(await readFile(new URL('verification.json',output),'utf8')).results}catch{ /* Start a fresh run if no checkpoint exists. */ }
const refresh=process.argv.find(arg=>arg.startsWith('--refresh='))?.slice(10).split(',')??[]
results=results.filter(result=>!refresh.includes(result.check))
const run=async(name,args,environment={})=>{
  if(results.some(result=>result.check===name&&result.passed)){console.log(`Already passed ${name}`);return}
  console.log(`Checking ${name}…`)
  const child=spawn(process.execPath,args,{env:{...process.env,...environment},windowsHide:true,stdio:['ignore','pipe','pipe']})
  let log='';child.stdout.on('data',data=>{log+=data});child.stderr.on('data',data=>{log+=data})
  const code=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('exit',resolve)})
  await writeFile(new URL(`${name}.log`,output),log)
  results=results.filter(result=>result.check!==name);results.push({check:name,passed:code===0})
  await writeFile(new URL('verification.json',output),JSON.stringify({infrastructure:'Local unit/build/browser verification; Supabase protocol fixture only. Real migration/RLS/OTP verification remains pending.',results},null,2)+'\n')
  if(code!==0){console.error(log);throw Error(`${name} failed (${code})`)}
  console.log(`Passed ${name}`)
}
const npm=process.env.npm_execpath
if(!npm)throw Error('Run through npm run verify:zp09')
const evidence=folder=>new URL(folder+'/',output).href
await run('unit',[npm,'test'])
await run('lint',[npm,'run','lint'])
await run('build',[npm,'run','build'])
await run('seo',[npm,'run','verify:seo'])
await run('artwork',['--test','--experimental-strip-types','scripts/process-solitaire-artwork.test.mjs'])
await run('accounts',['scripts/verify-accounts.mjs'])
await run('gameplay',['--experimental-strip-types','scripts/verify-gameplay.mjs'],{ZENPLAY_GAMEPLAY_EVIDENCE:evidence('gameplay'),ZENPLAY_TEST_CAPTURES:'0'})
await run('solitaire-design',['--experimental-strip-types','scripts/verify-solitaire-design.mjs'],{ZENPLAY_DESIGN_EVIDENCE:evidence('solitaire-design'),ZENPLAY_DESIGN_CAPTURES:'0'})
await run('daily',['--experimental-strip-types','scripts/verify-daily.mjs'],{ZENPLAY_EVIDENCE_DIR:evidence('daily'),ZENPLAY_DAILY_CAPTURES:'0'})
await run('progression',['--experimental-strip-types','scripts/verify-progression.mjs'],{ZENPLAY_EVIDENCE_DIR:evidence('progression'),ZENPLAY_TEST_CAPTURES:'0'})
await run('rewards',['--experimental-strip-types','scripts/verify-rewards.mjs'],{ZENPLAY_EVIDENCE_DIR:evidence('rewards'),ZENPLAY_REWARD_CAPTURES:'0'})
console.log(`ZP09 verification passed (${results.length} checks). Evidence: ${fileURLToPath(output)}`)
