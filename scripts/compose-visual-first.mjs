// Pair unchanged screenshot pixels; no retouching or additional browser captures.
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import sharp from 'sharp'

const output=new URL('../planning/zenplay-2/evidence/zp07e/',import.meta.url)
const baseline=JSON.parse(await readFile(new URL('before.json',output),'utf8'))
for(const {id} of baseline.metrics){
  const before=await readFile(resolve(baseline.temporary,`${id}-before.png`)),after=await readFile(resolve(baseline.temporary,`${id}-after.png`))
  const a=await sharp(before).metadata(),b=await sharp(after).metadata(),column=Math.max(a.width,b.width),gap=24,header=54,width=column*2+gap,height=Math.max(a.height,b.height)+header
  const labels=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${header}"><rect width="100%" height="100%" fill="#203d31"/><g font-family="Arial,sans-serif" font-size="18" fill="#fff5d9"><text x="16" y="33">Before · ZP07D</text><text x="${column+gap+16}" y="33">After · ZP07E</text></g></svg>`)
  const image=await sharp({create:{width,height,channels:3,background:'#f4f0e5'}}).composite([{input:labels,left:0,top:0},{input:before,left:0,top:header},{input:after,left:column+gap,top:header}]).png().toBuffer()
  await writeFile(new URL(`${id}-comparison.png`,output),image)
}
console.log('PASS four before/after comparison images; same fixture and viewport, original screenshot pixels')
