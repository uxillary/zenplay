import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve, sep } from 'node:path'
import sharp from 'sharp'
import { processAchievementArtwork } from './process-achievement-artwork.mjs'

const provenance={creator:'Disposable test fixture',origin:'Test SVG',rights:'Test-only fixture',approvedBy:'Automated test',approvedAt:'2026-12-10'}
const fixture=async run=>{
  const root=await mkdtemp(resolve(tmpdir(),'zenplay-achievement-test-'))
  const sourceRoot=resolve(root,'assets'),outputRoot=resolve(root,'delivery'),generatedPath=resolve(root,'generated.json')
  await mkdir(resolve(sourceRoot,'source'),{recursive:true})
  const options={sourceRoot,outputRoot,generatedPath}
  const manifest={schemaVersion:1,canvas:1024,assets:{}}
  const save=()=>writeFile(resolve(sourceRoot,'manifest.json'),JSON.stringify(manifest))
  const art=await sharp(Buffer.from('<svg width="1024" height="1024" xmlns="http://www.w3.org/2000/svg"><circle cx="512" cy="512" r="400" fill="#274e3c"/></svg>')).png().toBuffer()
  await writeFile(resolve(sourceRoot,'source/test.png'),art)
  try{await run({root,options,manifest,save,art})}finally{
    const absolute=resolve(root),temporary=resolve(tmpdir())
    assert.ok(absolute.startsWith(temporary+sep)&&absolute.split(sep).at(-1).startsWith('zenplay-achievement-test-'))
    await rm(absolute,{recursive:true,force:true})
  }
}

test('achievement artwork optimises incrementally, preserves originals and unrelated deliveries',async()=>fixture(async({options,manifest,save,art})=>{
  manifest.assets['first-finish']={source:'source/test.png',ownerApproved:true,provenance}
  await save()
  const first=await processAchievementArtwork(options)
  assert.deepEqual(first.errors,[]);assert.deepEqual(first.processed,['first-finish'])
  assert.deepEqual(await readFile(resolve(options.sourceRoot,'source/test.png')),art)
  const delivery=await readFile(resolve(options.outputRoot,'first-finish.webp'))
  const metadata=await sharp(delivery).metadata()
  assert.equal(metadata.width,512);assert.equal(metadata.height,512);assert.equal(metadata.hasAlpha,true);assert.ok(delivery.length<=45000)
  const second=await processAchievementArtwork(options)
  assert.deepEqual(second.unchanged,['first-finish'])
  manifest.assets['three-games']={source:'source/test.png',ownerApproved:true,provenance}
  await save()
  assert.deepEqual((await processAchievementArtwork({...options,only:'three-games'})).processed,['three-games'])
  assert.deepEqual(await readFile(resolve(options.outputRoot,'first-finish.webp')),delivery)
  const generated=JSON.parse(await readFile(options.generatedPath,'utf8'))
  assert.equal(Object.keys(generated.assets).length,2)
  assert.equal(generated.assets['achievement/first-finish'].provenance.creator,provenance.creator)
}))

test('unapproved, unprovenanced and escaped sources cannot become delivered artwork',async()=>fixture(async({options,manifest,save})=>{
  manifest.assets['first-finish']={source:'source/test.png',ownerApproved:false}
  await save();assert.deepEqual((await processAchievementArtwork(options)).pending,['first-finish'])
  manifest.assets['first-finish'].ownerApproved=true
  await save();assert.match((await processAchievementArtwork(options)).errors[0],/provenance/)
  manifest.assets['first-finish'].provenance=provenance
  manifest.assets['first-finish'].source='../outside.png'
  await save();assert.match((await processAchievementArtwork(options)).errors[0],/inside the source directory/)
  assert.match((await processAchievementArtwork({...options,only:'unknown'})).errors[0],/Unknown/)
}))

test('individual canvas and explicit sprite cells are validated; check mode writes nothing',async()=>fixture(async({options,manifest,save,art})=>{
  await writeFile(resolve(options.sourceRoot,'source/wrong.png'),await sharp(art).resize(512,512).png().toBuffer())
  manifest.assets['first-finish']={source:'source/wrong.png',ownerApproved:true,provenance}
  await save();assert.match((await processAchievementArtwork(options)).errors[0],/1024/)
  const sheet=await sharp({create:{width:4096,height:4096,channels:4,background:'#0000'}}).composite([{input:art,left:1024,top:2048}]).png().toBuffer()
  await writeFile(resolve(options.sourceRoot,'source/sheet.png'),sheet)
  manifest.assets['first-finish']={source:'source/sheet.png',cell:{column:1,row:2},ownerApproved:true,provenance}
  await save();const checked=await processAchievementArtwork({...options,check:true});assert.deepEqual(checked.errors,[])
  await assert.rejects(readFile(options.generatedPath))
  assert.deepEqual((await processAchievementArtwork(options)).processed,['first-finish'])
  manifest.assets['first-finish'].cell={column:4,row:0}
  await save();assert.match((await processAchievementArtwork(options)).errors[0],/Sprite sheets/)
}))
