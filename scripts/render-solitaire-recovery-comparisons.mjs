// Compose labelled, unretouched browser captures. No generated or redrawn card artwork.
import sharp from 'sharp'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
const root=new URL('../planning/zenplay-2/evidence/solitaire-recovery/',import.meta.url)
await mkdir(root,{recursive:true})
const scenes=[
  ['new-320',320,'New game at 320px','new-320.png'],
  ['new-390',390,'New game at 390px','new-390.png'],
  ['long-390',390,'Long stack at 390px','long-390.png'],
  ['courts-390',390,'All 12 Classic courts at 390px','courts-simplified-classic-390.png'],
]
for(const [name,width,title,historical] of scenes) {
  const current=name==='courts-390'?'courts-classic-classic-390.png':`${name}.png`
  const sources=[new URL(`../../../../context/M19I_evidence/${historical}`,root),new URL(`before/${current}`,root),new URL(`after/${current}`,root)]
  const labels=['M19I historical baseline','Current branch before recovery','Recovered — owner review pending']
  const buffers=await Promise.all(sources.map(x=>readFile(x)))
  const heights=await Promise.all(buffers.map(async b=>(await sharp(b).metadata()).height))
  const heading=Buffer.from(`<svg width="${width*3}" height="68"><rect width="100%" height="100%" fill="#f8f6ef"/><text x="10" y="23" font-family="Arial" font-size="17" fill="#172b23">${title}</text>${labels.map((label,i)=>`<text x="${i*width+10}" y="52" font-family="Arial" font-size="13" fill="#172b23">${label}</text>`).join('')}</svg>`)
  await sharp({create:{width:width*3,height:Math.max(...heights)+68,channels:4,background:'#eee'}}).composite([{input:heading,left:0,top:0},...buffers.map((input,i)=>({input,left:i*width,top:68}))]).png().toFile(fileURLToPath(new URL(`comparison-${name}.png`,root)))
}
await writeFile(new URL('index.html',root),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Solitaire recovery visual review</title><style>body{font:16px/1.5 system-ui;background:#f8f6ef;color:#172b23;max-width:1280px;margin:auto;padding:24px}img{max-width:100%;height:auto}a{color:#18543b}.scenes{display:flex;flex-wrap:wrap;gap:20px}.scenes figure{margin:0}.scenes img{width:390px;max-width:100%}h2{margin-top:48px}</style><h1>Solitaire mobile recovery — owner visual review</h1><p>Left: historical M19I. Centre: branch before recovery, explicitly set to Simplified for composition comparison. Right: recovered. New deals are random and differ; court and long-stack comparisons use the same complete 52-card fixtures. No screenshot artwork is redrawn. <a href="before/fresh-default-390.png">Before actual fresh default: Traditional</a> · <a href="after/fresh-default-390.png">Recovered fresh default: Simplified</a>.</p>${scenes.map(([name,,title])=>`<h2>${title}</h2><a href="comparison-${name}.png"><img src="comparison-${name}.png" alt="${title}: historical, regressed and recovered side by side"></a>`).join('')}<h2>Additional actual gameplay</h2><div class="scenes">${['recommended-appearance-320','recommended-appearance-390','new-360','new-430','new-768','new-1280','long-full-390','long-bottom-390','courts-classic-large-print-390','courts-heritage-classic-390','courts-heritage-large-print-390','courts-traditional-390','traditional-390','accessible-390','drag-390','accessible-drag-390','heritage-drag-390','mouse-drag-1280'].map(name=>`<figure><figcaption>${name}</figcaption><a href="after/${name}.png"><img loading="lazy" src="after/${name}.png" alt="${name}"></a></figure>`).join('')}</div><p>Physical-device, installed PWA, real zoom and assistive-technology approval remain pending. No commit, push or deployment.</p></html>`)
console.log('Wrote four historical/before/after comparisons and the review gallery.')
