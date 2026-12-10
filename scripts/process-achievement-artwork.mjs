// Incremental owner-artwork delivery. Sources are read only; no artwork is generated.
import { createHash } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { achievements } from '../src/progression/catalogue.ts'

const recipe = 'achievement-webp-v1'
export const hash = bytes => createHash('sha256').update(bytes).digest('hex')
export const json = async (path, fallback) => { try { return JSON.parse(await readFile(path,'utf8')) } catch (error) { if(error.code==='ENOENT')return fallback;throw error } }
export const atomicWrite = async (path, bytes) => { await mkdir(dirname(path),{recursive:true});await writeFile(`${path}.tmp`,bytes);await rename(`${path}.tmp`,path) }
const normal = path => process.platform==='win32' ? resolve(path).toLowerCase() : resolve(path)
export const within = (root, path) => normal(path).startsWith(normal(root)+sep)

export async function processAchievementArtwork({sourceRoot,outputRoot,generatedPath,only,check=false}) {
  if(normal(sourceRoot)===normal(outputRoot)||within(sourceRoot,outputRoot)||within(outputRoot,sourceRoot))throw Error('Source and delivery directories must be separate and non-nested')
  const manifest=await json(resolve(sourceRoot,'manifest.json'),null)
  if(manifest?.schemaVersion!==1 || manifest.canvas!==1024 || !manifest.assets || typeof manifest.assets!=='object' || Array.isArray(manifest.assets))throw Error('Expected achievement manifest V1 with a 1024px canvas')
  const previous=await json(generatedPath,{schemaVersion:1,recipe,assets:{}})
  if(previous.schemaVersion!==1 || !previous.assets)throw Error('Unsupported generated artwork manifest; existing data is kept')
  const next=structuredClone(previous),processed=[],unchanged=[],pending=[],errors=[]
  const ids=only ? [only] : Object.keys(manifest.assets)
  for(const id of ids) {
    try {
      const achievement=achievements.find(item=>item.id===id)
      const entry=manifest.assets[id]
      if(!achievement||!entry)throw Error('Unknown or unmapped semantic achievement ID')
      if(entry.ownerApproved!==true){pending.push(id);continue}
      const provenance=entry.provenance
      if(!provenance || !['creator','origin','rights','approvedBy','approvedAt'].every(field=>typeof provenance[field]==='string'&&provenance[field].trim()) || !Number.isFinite(Date.parse(provenance.approvedAt)))throw Error('Approved artwork requires complete provenance and an approval date')
      if(typeof entry.source!=='string')throw Error('A source path is required')
      const source=resolve(sourceRoot,entry.source),delivery=resolve(outputRoot,`${id}.webp`)
      if(!within(resolve(sourceRoot,'source'),source)||!within(outputRoot,delivery)||!['.png','.webp'].includes(extname(source).toLowerCase()))throw Error('Source must be a PNG/WebP inside the source directory')
      const bytes=await readFile(source),sourceHash=hash(bytes)
      let image=sharp(bytes,{limitInputPixels:20_000_000})
      const metadata=await image.metadata()
      if((metadata.pages??1)!==1)throw Error('Animation and multipage artwork are unsupported')
      if(entry.cell!==undefined) {
        const {column,row}=entry.cell
        if(metadata.width!==4096||metadata.height!==4096||![column,row].every(value=>Number.isInteger(value)&&value>=0&&value<4))throw Error('Sprite sheets must be 4096×4096 with explicit 0–3 column and row')
        image=image.extract({left:column*1024,top:row*1024,width:1024,height:1024})
      } else if(metadata.width!==1024||metadata.height!==1024)throw Error('Individual emblems must be exactly 1024×1024; no stretching or automatic cropping')
      if(!metadata.hasAlpha)throw Error('Emblems require a transparent background')
      const extracted=await image.png().toBuffer()
      const stats=await sharp(extracted).stats()
      if(stats.channels[3]?.min===255||stats.channels[3]?.max===0)throw Error('Emblem must contain both visible artwork and background transparency')
      const assetRecipe=JSON.stringify({recipe,cell:entry.cell??null,provenance})
      const prior=previous.assets[achievement.artworkRef]
      if(prior?.sourceHash===sourceHash&&prior.recipe===assetRecipe) {
        try {const existing=await readFile(delivery);if(hash(existing)===prior.outputHash&&existing.length===prior.bytes&&existing.length<=45000){unchanged.push(id);continue}}catch{/* Rebuild missing/damaged delivery only. */}
      }
      const output=await sharp(extracted).resize(512,512,{fit:'contain'}).webp({quality:86,alphaQuality:100,effort:4}).toBuffer()
      if(output.length>45000)throw Error('512px delivery exceeds the 45,000-byte budget; simplify the source rather than silently reducing quality')
      next.assets[achievement.artworkRef]={file:`${id}.webp`,approved:true,bytes:output.length,sourceHash,outputHash:hash(output),recipe:assetRecipe,provenance}
      if(!check)await atomicWrite(delivery,output)
      processed.push(id)
    }catch(error){errors.push(`${id}: ${error.message}`)}
  }
  if(!check && processed.length)await atomicWrite(generatedPath,JSON.stringify(next,null,2)+'\n')
  return {processed,unchanged,pending,errors,check}
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const root=fileURLToPath(new URL('../',import.meta.url))
  const result=await processAchievementArtwork({sourceRoot:resolve(root,'assets/achievements'),outputRoot:resolve(root,'public/achievements'),generatedPath:resolve(root,'src/progression/achievement-artwork.generated.json'),check:process.argv.includes('--check'),only:process.argv.find(arg=>arg.startsWith('--only='))?.slice(7)})
  console.log(JSON.stringify(result,null,2));if(result.errors.length)process.exitCode=1
}
