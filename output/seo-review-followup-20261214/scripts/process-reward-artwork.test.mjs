import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve, sep } from 'node:path'
import sharp from 'sharp'
import { processRewardArtwork } from './process-reward-artwork.mjs'

const provenance={creator:'Disposable test fixture',origin:'Test-only generated pixels',rights:'Test fixture only',approvedBy:'Automated fixture',approvedAt:'2026-12-10'}
const fixture=async run=>{
  const root=await mkdtemp(resolve(tmpdir(),'zenplay-reward-test-')),sourceRoot=resolve(root,'assets'),outputRoot=resolve(root,'delivery'),generatedPath=resolve(root,'generated.json')
  await mkdir(resolve(sourceRoot,'source'),{recursive:true})
  const manifest={schemaVersion:1,assets:{}},options={sourceRoot,outputRoot,generatedPath},save=()=>writeFile(resolve(sourceRoot,'manifest.json'),JSON.stringify(manifest))
  const back=await sharp({create:{width:1024,height:1536,channels:4,background:'#244b3b'}}).png().toBuffer(),cloth=await sharp({create:{width:1024,height:1024,channels:3,background:'#284c59'}}).png().toBuffer()
  await writeFile(resolve(sourceRoot,'source/back.png'),back);await writeFile(resolve(sourceRoot,'source/cloth.png'),cloth)
  try{await run({root,options,manifest,save,back,cloth})}finally{const absolute=resolve(root);assert.ok(absolute.startsWith(resolve(tmpdir())+sep)&&absolute.split(sep).at(-1).startsWith('zenplay-reward-test-'));await rm(absolute,{recursive:true,force:true})}
}
test('reward imports preserve originals, deliver exact geometry and skip unchanged output without touching another item',async()=>fixture(async({options,manifest,save,back})=>{
  manifest.assets['laurel-back']={source:'source/back.png',ownerApproved:true,provenance};await save()
  assert.deepEqual((await processRewardArtwork(options)).processed,['laurel-back'])
  const delivery=await readFile(resolve(options.outputRoot,'laurel-back.webp')),metadata=await sharp(delivery).metadata()
  assert.equal(metadata.width,400);assert.equal(metadata.height,600);assert.ok(delivery.length<=70000)
  assert.deepEqual(await readFile(resolve(options.sourceRoot,'source/back.png')),back)
  assert.deepEqual((await processRewardArtwork(options)).unchanged,['laurel-back'])
  manifest.assets['twilight-felt']={source:'source/cloth.png',ownerApproved:true,provenance};await save()
  assert.deepEqual((await processRewardArtwork({...options,only:'twilight-felt'})).processed,['twilight-felt'])
  assert.deepEqual(await readFile(resolve(options.outputRoot,'laurel-back.webp')),delivery)
  assert.equal((await sharp(await readFile(resolve(options.outputRoot,'twilight-felt.webp'))).metadata()).width,512)
}))
test('unapproved, unprovenanced, wrong-canvas and escaped sources cannot replace approved deliveries; check is read only',async()=>fixture(async({options,manifest,save})=>{
  manifest.assets['laurel-back']={source:'source/back.png',ownerApproved:true,provenance};await save();await processRewardArtwork(options)
  const delivery=await readFile(resolve(options.outputRoot,'laurel-back.webp')),generated=await readFile(options.generatedPath)
  manifest.assets['laurel-back'].source='source/cloth.png';await save();assert.match((await processRewardArtwork(options)).errors[0],/1024×1536/)
  assert.deepEqual(await readFile(resolve(options.outputRoot,'laurel-back.webp')),delivery)
  manifest.assets['laurel-back'].source='../escape.png';await save();assert.match((await processRewardArtwork(options)).errors[0],/inside the source directory/)
  delete manifest.assets['laurel-back'].provenance;await save();assert.match((await processRewardArtwork(options)).errors[0],/provenance/)
  manifest.assets['laurel-back'].ownerApproved=false;await save();assert.deepEqual((await processRewardArtwork(options)).pending,['laurel-back'])
  manifest.assets['twilight-felt']={source:'source/cloth.png',ownerApproved:true,provenance};await save();assert.deepEqual((await processRewardArtwork({...options,only:'twilight-felt',check:true})).processed,['twilight-felt'])
  assert.deepEqual(await readFile(options.generatedPath),generated)
  await assert.rejects(readFile(resolve(options.outputRoot,'twilight-felt.webp')))
}))
