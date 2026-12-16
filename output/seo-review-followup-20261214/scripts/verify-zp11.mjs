import { spawn } from 'node:child_process'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
const output=new URL('../planning/zenplay-2/evidence/zp11/',import.meta.url)
await mkdir(output,{recursive:true})
let results=[]
if(process.argv.includes('--resume'))try{results=JSON.parse(await readFile(new URL('verification.json',output),'utf8')).results}catch{/* No checkpoint */}
const refresh=process.argv.find(arg=>arg.startsWith('--refresh='))?.slice(10).split(',')??[]
results=results.filter(result=>!refresh.includes(result.check))
const run=async(name,script,environment={})=>{
 if(results.some(r=>r.check===name&&r.passed)){console.log(`Already passed ${name}`);return}
 console.log(`Checking ${name}…`)
 const child=spawn(process.execPath,[process.env.npm_execpath,'run',script],{env:{...process.env,...environment},windowsHide:true,stdio:['ignore','pipe','pipe']})
 let log='';child.stdout.on('data',data=>{log+=data});child.stderr.on('data',data=>{log+=data})
 const code=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('exit',resolve)})
 await writeFile(new URL(`${name}.log`,output),log)
 results=results.filter(r=>r.check!==name);results.push({check:name,passed:code===0})
 await writeFile(new URL('verification.json',output),JSON.stringify({infrastructure:'Local browser/SDK/handler simulation; no remote Stripe, Supabase, migration or PostgreSQL/RLS execution.',results},null,2)+'\n')
 if(code!==0){console.error(log);throw Error(`${name} failed (${code})`)}console.log(`Passed ${name}`)
}
if(!process.env.npm_execpath)throw Error('Use npm run verify:zp11')
const evidence=folder=>new URL(folder+'/',output).href
await run('unit','test')
await run('lint','lint')
await run('build','build')
await run('seo','verify:seo')
await run('artwork','test:solitaire-artwork')
await run('commerce','test:commerce')
await run('all-eight-browser-offline','test:seo-browser')
await run('gameplay','test:gameplay',{ZENPLAY_GAMEPLAY_EVIDENCE:evidence('gameplay'),ZENPLAY_TEST_CAPTURES:'0'})
await run('solitaire-design','test:solitaire-design',{ZENPLAY_DESIGN_EVIDENCE:evidence('solitaire-design'),ZENPLAY_DESIGN_CAPTURES:'0'})
await run('rewards','test:rewards',{ZENPLAY_EVIDENCE_DIR:evidence('rewards'),ZENPLAY_REWARD_CAPTURES:'0'})
await run('accounts','test:accounts',{ZENPLAY_EVIDENCE_DIR:evidence('accounts'),ZENPLAY_ACCOUNT_CAPTURES:'0'})
console.log(`ZP11 verification passed (${results.length} checks). Remote commercial release gates remain open.`)
