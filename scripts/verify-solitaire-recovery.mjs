// Run the requested full regression matrix while retaining every historical evidence file.
import { spawn, execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

const output = new URL('../planning/zenplay-2/evidence/solitaire-recovery/verification/', import.meta.url)
await mkdir(output,{recursive:true})
const suites = ['test','typecheck','lint','build','verify:seo','verify:game-identities',
  'test:solitaire-artwork','test:achievement-artwork','test:reward-artwork',
  'test:seo-browser','test:gameplay','test:solitaire','test:mahjong','test:visual-polish',
  'test:puzzles','test:remaining','test:games-room','test:progression','test:daily',
  'test:collection','test:rewards','test:visual-first','test:solitaire-design']
const requested=process.argv.slice(2)
const selected=requested.length?suites.filter(x=>requested.includes(x)):suites
if(requested.some(x=>!suites.includes(x)))throw Error('Unknown suite')
const paths=execFileSync('git',['ls-files','planning/zenplay-2/evidence'],{encoding:'utf8',windowsHide:true}).trim().split('\n')
const historical=new Map(await Promise.all(paths.map(async path=>[path,await readFile(path)])))
const results=requested.length?JSON.parse(await readFile(new URL('results.json',output),'utf8').catch(()=>'[]')).filter(x=>!selected.includes(x.script)):[]
try {
  for(const script of selected) {
    console.log(`START ${script}`)
    const started=new Date().toISOString(),chunks=[]
    const env={...process.env}
    for(const key of Object.keys(env))if(key.startsWith('ZENPLAY_')&&key!=='ZENPLAY_TEST_BROWSER')delete env[key]
    env.ZENPLAY_EVIDENCE_DIR=new URL(`${script.replaceAll(':','-')}/`,output).href
    const exitCode=await new Promise((resolve,reject)=>{
      const child=spawn(process.platform==='win32'?'cmd.exe':'npm',process.platform==='win32'?['/d','/s','/c',`npm run ${script}`]:['run',script],{env,windowsHide:true,stdio:['ignore','pipe','pipe']})
      child.stdout.on('data',data=>chunks.push(data));child.stderr.on('data',data=>chunks.push(data))
      child.on('error',reject);child.on('close',resolve)
    })
    const log=`${script.replaceAll(':','-')}.txt`
    await writeFile(new URL(log,output),Buffer.concat(chunks))
    const changed=[]
    for(const [path,original] of historical) {
      const current=await readFile(path)
      if(!current.equals(original)) {
        const copy=new URL(`${script.replaceAll(':','-')}/${path.split('/evidence/')[1]}`,output)
        await mkdir(new URL('.',copy),{recursive:true});await writeFile(copy,current)
        await writeFile(path,original);changed.push(path)
      }
    }
    results.push({script,started,finished:new Date().toISOString(),exitCode,log,evidenceCopies:changed})
    await writeFile(new URL('results.json',output),JSON.stringify(results,null,2)+'\n')
    console.log(`${exitCode===0?'PASS':'FAIL'} ${script}`)
    if(exitCode!==0)console.log(Buffer.concat(chunks).toString().slice(-5000))
  }
} finally {
  for(const [path,original] of historical)if(!(await readFile(path)).equals(original))await writeFile(path,original)
}
if(results.some(x=>x.exitCode!==0))process.exitCode=1
