// Run relevant checks sequentially so isolated Edge/Vite sessions do not compete.
// Preserve earlier milestones' checked-in evidence; retain fresh copies under ZP05C.
import { spawn } from 'node:child_process'
import { readFile, writeFile, mkdir } from 'node:fs/promises'

const output=new URL('../planning/zenplay-2/evidence/zp05c/regressions/',import.meta.url)
await mkdir(output,{recursive:true})
const suites=[
  ['test'],['lint'],['build'],['verify:seo'],['verify:game-identities'],['test:solitaire-artwork'],
  ['test:seo-browser'],['test:gameplay','zp03'],['test:solitaire','zp04b'],['test:mahjong','zp05a'],
  ['test:visual-polish','zp05a-1'],['test:puzzles','zp05b'],['test:remaining'],
]
const start=process.argv[2]?suites.findIndex(([name])=>name===process.argv[2]):0
if(start<0) throw Error('Unknown starting check')
const results=start?JSON.parse(await readFile(new URL('results.json',output),'utf8')).results.filter(result=>suites.findIndex(([name])=>name===result.script)<start):[]
const environment={...process.env}
for(const name of Object.keys(environment)) if(name.startsWith('ZENPLAY_')&&name!=='ZENPLAY_TEST_BROWSER') delete environment[name]
for(const [script,evidence] of suites.slice(start)) {
  const slug=script.replaceAll(':','-'), started=new Date().toISOString()
  const historical=evidence?new URL(`../planning/zenplay-2/evidence/${evidence}/checks.json`,import.meta.url):null
  const original=historical?await readFile(historical):null
  console.log(`START ${script}`)
  const chunks=[]
  let code
  try {
    code=await new Promise((resolve,reject)=>{
      const child=spawn(process.platform==='win32'?'cmd.exe':'npm',process.platform==='win32'?['/d','/s','/c',`npm run ${script}`]:['run',script],{env:environment,windowsHide:true,stdio:['ignore','pipe','pipe']})
      child.stdout.on('data',chunk=>chunks.push(chunk)); child.stderr.on('data',chunk=>chunks.push(chunk))
      child.on('error',reject); child.on('close',resolve)
    })
    await writeFile(new URL(`${slug}.txt`,output),Buffer.concat(chunks))
    if(historical) await writeFile(new URL(`${slug}-checks.json`,output),await readFile(historical))
  } finally {
    if(original) await writeFile(historical,original)
  }
  results.push({script,started,finished:new Date().toISOString(),exitCode:code,log:`${slug}.txt`})
  await writeFile(new URL('results.json',output),JSON.stringify({production:true,results},null,2))
  console.log(`${code===0?'PASS':'FAIL'} ${script}`)
  if(code!==0) { console.log(Buffer.concat(chunks).toString().slice(-8000));process.exitCode=1;break }
}
