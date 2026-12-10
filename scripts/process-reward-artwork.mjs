// Incremental owner imports, sharing the Cabinet pipeline's path/hash/atomic helpers.
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { atomicWrite, hash, json, within } from './process-achievement-artwork.mjs'
import { rewards } from '../src/rewards/catalogue.ts'

const recipe='reward-webp-v1'
export const rewardArtworkProfile=reward=>reward.slot==='solitaire-back'?{width:1024,height:1536,outWidth:400,outHeight:600,budget:70000}:{width:1024,height:1024,outWidth:512,outHeight:512,budget:reward.slot==='puzzle-paper'?35000:80000}
export async function processRewardArtwork({sourceRoot,outputRoot,generatedPath,only,check=false}) {
  if(resolve(sourceRoot)===resolve(outputRoot)||within(sourceRoot,outputRoot)||within(outputRoot,sourceRoot))throw Error('Source and delivery roots must be separate and non-nested')
  const manifest=await json(resolve(sourceRoot,'manifest.json'),null)
  if(manifest?.schemaVersion!==1||!manifest.assets||typeof manifest.assets!=='object'||Array.isArray(manifest.assets))throw Error('Expected reward artwork manifest V1')
  const previous=await json(generatedPath,{schemaVersion:1,recipe,assets:{}})
  if(previous.schemaVersion!==1||!previous.assets)throw Error('Unsupported generated manifest; existing artwork is kept')
  const next=structuredClone(previous),processed=[],unchanged=[],pending=[],errors=[]
  for(const id of only?[only]:Object.keys(manifest.assets))try {
    const reward=rewards.find(item=>item.id===id),entry=manifest.assets[id]
    if(!reward||!entry)throw Error('Unknown or unmapped reward ID')
    if(entry.ownerApproved!==true){pending.push(id);continue}
    const provenance=entry.provenance
    if(!provenance||!['creator','origin','rights','approvedBy','approvedAt'].every(field=>typeof provenance[field]==='string'&&provenance[field].trim())||!Number.isFinite(Date.parse(provenance.approvedAt)))throw Error('Complete provenance and approval date are required')
    if(typeof entry.source!=='string'||!['.png','.webp'].some(extension=>entry.source.toLowerCase().endsWith(extension)))throw Error('Supply a PNG or WebP original')
    const source=resolve(sourceRoot,entry.source),delivery=resolve(outputRoot,`${id}.webp`)
    if(!within(resolve(sourceRoot,'source'),source)||!within(outputRoot,delivery))throw Error('Source must stay inside the source directory')
    const original=await readFile(source),metadata=await sharp(original,{limitInputPixels:4_000_000}).metadata(),profile=rewardArtworkProfile(reward)
    if((metadata.pages??1)!==1||metadata.width!==profile.width||metadata.height!==profile.height)throw Error(`Expected a single ${profile.width}×${profile.height} canvas; no cropping or stretching`)
    if(reward.slot!=='solitaire-back'&&metadata.hasAlpha&&(await sharp(original).stats()).channels[3]?.min!==255)throw Error('Surface/paper textures must be opaque seamless tiles')
    const sourceHash=hash(original),assetRecipe=JSON.stringify({recipe,profile,provenance}),prior=previous.assets[reward.artworkRef]
    if(prior?.sourceHash===sourceHash&&prior.recipe===assetRecipe)try{const existing=await readFile(delivery);if(hash(existing)===prior.outputHash&&existing.length===prior.bytes&&existing.length<=profile.budget){unchanged.push(id);continue}}catch{/* Repair only missing/damaged deliveries. */}
    const output=await sharp(original).toColourspace('srgb').resize(profile.outWidth,profile.outHeight,{fit:'contain'}).webp({quality:86,alphaQuality:100,effort:4}).toBuffer()
    if(output.length>profile.budget)throw Error(`Delivery exceeds ${profile.budget} bytes; simplify the original`)
    if(!check)await atomicWrite(delivery,output)
    next.assets[reward.artworkRef]={file:`${id}.webp`,approved:true,bytes:output.length,sourceHash,outputHash:hash(output),recipe:assetRecipe,provenance}
    processed.push(id)
  }catch(error){errors.push(`${id}: ${error.message}`)}
  if(!check&&processed.length)await atomicWrite(generatedPath,JSON.stringify(next,null,2)+'\n')
  return {processed,unchanged,pending,errors,check}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const root=fileURLToPath(new URL('../',import.meta.url))
  const result=await processRewardArtwork({sourceRoot:resolve(root,'assets/rewards'),outputRoot:resolve(root,'public/rewards'),generatedPath:resolve(root,'src/rewards/artwork.generated.json'),only:process.argv.find(arg=>arg.startsWith('--only='))?.slice(7),check:process.argv.includes('--check')})
  console.log(JSON.stringify(result,null,2));if(result.errors.length)process.exitCode=1
}
