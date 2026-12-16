// Incremental, presentation-only pipeline. Originals are never modified.
import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises'
import { resolve, extname, basename, join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

export const requiredArtwork = ['clubs', 'diamonds', 'hearts', 'spades'].flatMap(suit => ['jack', 'queen', 'king'].map(rank => `${rank}_of_${suit}`)).concat(['back-blue', 'back-red'])
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const recipe = 'heritage-webp-v2-srgb'
const atomicWrite = async (path, bytes) => { await writeFile(`${path}.tmp`, bytes); await rename(`${path}.tmp`, path) }
const readJson = async path => { try { return JSON.parse(await readFile(path, 'utf8')) } catch { return null } }

export async function processArtwork({ source, output, resize = false, requireComplete = false }) {
  const normalise = path => process.platform === 'win32' ? resolve(path).toLowerCase() : resolve(path)
  const sourcePath = normalise(source), outputPath = normalise(output)
  if (sourcePath === outputPath || outputPath.startsWith(sourcePath + sep) || sourcePath.startsWith(outputPath + sep)) throw Error('Source and browser output directories must be separate, non-nested paths to preserve originals')
  await mkdir(source, { recursive: true })
  await mkdir(output, { recursive: true })
  const previous = await readJson(join(output, 'manifest.json'))
  const provenance = await readJson(join(source, 'provenance.json'))
  const imports = await readJson(join(source, 'imports.json'))
  const browserWidth = imports?.browserWidth ?? 720
  const quality = imports?.quality ?? 82
  if (![360, 480, 720].includes(browserWidth) || !Number.isInteger(quality) || quality < 65 || quality > 90) throw Error('Invalid browser dimensions or quality in imports.json')
  const assets = {}, errors = [], warnings = [], unchanged = [], processed = []
  const names = await readdir(source)
  const candidates = new Map()
  for (const name of names) {
    if (['README.md', '.gitkeep', 'provenance.json', 'imports.json'].includes(name) || name.startsWith('.') || imports?.ignored?.[name]) continue
    const mapping = Object.entries(imports?.assets ?? {}).find(([, entry]) => entry.source === name)
    const extension = extname(name).toLowerCase(), id = mapping?.[0] ?? basename(name, extname(name))
    const kind = /^(jack|queen|king)_of_(clubs|diamonds|hearts|spades)$/.test(id) ? 'court'
      : /^back-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) ? 'back'
      : /^felt-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) ? 'texture'
      : id === 'games-room' || /^background-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) ? 'background' : null
    if (!kind || !['.png', '.webp', '.svg'].includes(extension) || (!mapping && name !== name.toLowerCase())) {
      errors.push(`${name}: unsupported filename or format (see assets/README.md)`); continue
    }
    if (candidates.has(id)) { errors.push(`${id}: duplicate source formats; supply one master per asset`); candidates.set(id, null) }
    else candidates.set(id, { name, kind, extension, transform: mapping?.[1] })
  }
  for (const [id, entry] of Object.entries(imports?.assets ?? {})) if (!names.includes(entry.source)) errors.push(`${id}: mapped source ${entry.source} is missing`)
  for (const [id, candidate] of candidates) {
    if (!candidate) continue
    const { name, kind, extension, transform } = candidate
    try {
      const bytes = await readFile(join(source, name)), sourceHash = hash(bytes)
      const assetRecipe = JSON.stringify({recipe,browserWidth,quality,transform})
      const prior = previous?.assets?.[id], file = `${id}.webp`
      if (prior?.sourceHash === sourceHash && prior?.recipe === assetRecipe && prior?.file === file) {
        try {
          const existing = await readFile(join(output,file))
          if (hash(existing) === prior.outputHash && existing.length === prior.bytes && existing.length <= (kind==='background'?250000:80000)) { assets[id] = prior; unchanged.push(name); continue }
        } catch { /* Rebuild damaged or deleted output. */ }
      }
      if (extension === '.svg') {
        const svg = bytes.toString('utf8')
        const references = [...svg.matchAll(/\b(?:xlink:)?href\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)].map(match => (match[1] ?? match[2]).trim())
        const paints = [...svg.matchAll(/url\s*\(\s*(["']?)(.*?)\1\s*\)/gi)].map(match => match[2].trim())
        if (/<(?:script|foreignObject|text)\b|\bon\w+\s*=|@import|@font-face|font-family\s*:|expression\s*\(|<!ENTITY|<!DOCTYPE/i.test(svg) || [...references, ...paints].some(reference => !/^#[a-z_][\w:.-]*$/i.test(reference))) throw Error('SVG must be self-contained paths/shapes with no scripts, fonts or external resources; internal gradients/references are supported')
        if ((kind === 'court' || kind === 'back') && !/viewBox\s*=\s*["']0\s+0\s+360\s+540["']/i.test(svg)) throw Error('card SVG requires viewBox="0 0 360 540"')
      }
      let image = sharp(bytes, { limitInputPixels: 80_000_000, density: extension === '.svg' ? 144 : 72 }).rotate()
      const metadata = await image.metadata()
      if (metadata.pages > 1) throw Error('animated/multipage images are not supported')
      let width = metadata.autoOrient?.width ?? metadata.width, height = metadata.autoOrient?.height ?? metadata.height
      const card = kind === 'court' || kind === 'back'
      if (transform && card) {
        const inset = transform.inset ?? 0
        if (!Number.isInteger(inset) || inset < 0 || inset > 120 || transform.fit !== 'contain') throw Error('mapped cards require fit=contain and an inset of 0–120 master pixels')
        if (transform.crop) {
          const { left, top, width: cropWidth, height: cropHeight } = transform.crop
          if (![left,top,cropWidth,cropHeight].every(Number.isInteger) || left < 0 || top < 0 || cropWidth <= 0 || cropHeight <= 0 || left+cropWidth > width || top+cropHeight > height) throw Error('crop must be an explicit rectangle inside the original')
          image.extract(transform.crop)
        }
        const inner = await image.resize(720-inset*2,1080-inset*2,{fit:'inside'}).png().toBuffer()
        const size = await sharp(inner).metadata()
        image = sharp({create:{width:720,height:1080,channels:3,background:'#fffdf6'}}).composite([{input:inner,left:Math.floor((720-size.width)/2),top:Math.floor((1080-size.height)/2)}])
        if (transform.doubleEndedFrom) {
          if (transform.doubleEndedFrom !== 'top') throw Error('doubleEndedFrom currently supports only an explicit top-half derivation')
          const master = await image.png().toBuffer()
          const upper = await sharp(master).extract({left:0,top:0,width:720,height:540}).png().toBuffer()
          const lower = await sharp(upper).rotate(180).png().toBuffer()
          image = sharp({create:{width:720,height:1080,channels:3,background:'#fffdf6'}}).composite([{input:upper,left:0,top:0},{input:lower,left:0,top:540}])
        }
        width = 720; height = 1080
      }
      if (card || kind === 'texture') {
        const targetWidth = card ? 720 : 512, targetHeight = card ? 1080 : 512
        if (Math.abs(width / height - targetWidth / targetHeight) > 0.002) throw Error(`expected ${card ? '2:3 portrait' : 'square'} proportions, received ${width}×${height}; artwork is never stretched or cropped`)
        if (width !== targetWidth || height !== targetHeight) {
          if (!resize && extension !== '.svg') throw Error(`expected ${targetWidth}×${targetHeight}, received ${width}×${height}; use --resize for proportional resizing`)
          image.resize(targetWidth, targetHeight, { fit: 'inside' })
        }
        width = targetWidth; height = targetHeight
      } else if (width > 1920 || height > 1080) {
        if (!resize) throw Error('background exceeds 1920×1080; use --resize')
        const scale = Math.min(1920 / width, 1080 / height)
        width = Math.round(width * scale); height = Math.round(height * scale)
        image.resize(width, height, { fit: 'inside' })
      }
      let inspection
      if (card && transform) {
        const master = await image.clone().removeAlpha().raw().toBuffer()
        const ink = (x,y) => Math.min(master[(y*720+x)*3],master[(y*720+x)*3+1],master[(y*720+x)*3+2]) < 170
        let cornerInkPixels = 0, edgeInkPixels = 0, rotationalDifference = 0
        if (kind === 'court') for(let y=0;y<290;y++) for(let x=0;x<150;x++) cornerInkPixels += Number(ink(x,y)) + Number(ink(719-x,1079-y))
        if (kind === 'back') for(let y=0;y<1080;y++) for(let x=0;x<720;x++) if(x<24||x>=696||y<24||y>=1056) edgeInkPixels += Number(ink(x,y))
        for(let i=0;i<master.length;i++) rotationalDifference += Math.abs(master[i]-master[master.length-3-i+2*(i%3)])
        inspection = {cornerInkPixels,edgeInkPixels,rotationMeanAbsoluteDifference:Number((rotationalDifference/master.length).toFixed(2)),symmetry:transform.doubleEndedFrom==='top'?'Exact 180° master symmetry derived from the supplied upper half. Original preserved; owner acceptance pending.':'Supplied double-ended composition; owner acceptance pending.'}
        if (cornerInkPixels || edgeInkPixels) throw Error(`index/safe inset clearance failed (${cornerInkPixels} corner ink pixels, ${edgeInkPixels} edge ink pixels)`)
        // Flatten composite before proportional browser resizing (Sharp composites
        // otherwise apply after resize and can exceed the output canvas).
        image = sharp(await image.png().toBuffer())
      }
      if (card) image.resize(browserWidth,Math.round(browserWidth*1.5))
      const browserBytes = await image.toColourspace('srgb').flatten({ background: '#fffdf6' }).webp({ quality, effort: 6 }).toBuffer()
      const budget = kind === 'background' ? 250_000 : 80_000
      if (browserBytes.length > budget) throw Error(`${browserBytes.length} bytes exceeds ${budget} byte budget`)
      await atomicWrite(join(output, file), browserBytes)
      assets[id] = { kind, file, width:card?browserWidth:width, height:card?Math.round(browserWidth*1.5):height, masterWidth:width, masterHeight:height, bytes: browserBytes.length, source: name, sourceHash, outputHash: hash(browserBytes), recipe:assetRecipe, ...(transform?{transform,inspection}:{}) }
      processed.push(name)
    } catch (error) { errors.push(`${name}: ${error.message}`) }
  }
  const missing = requiredArtwork.filter(id => !assets[id])
  const cardBytes = Object.values(assets).filter(a => a.kind === 'court' || a.kind === 'back').reduce((sum, a) => sum + a.bytes, 0)
  const totalBytes = Object.values(assets).reduce((sum, a) => sum + a.bytes, 0)
  if (cardBytes > 700_000) errors.push(`combined cards/backs: ${cardBytes} bytes exceeds 700000 byte pack budget`)
  if (!provenance?.creator || !provenance?.date || !provenance?.rights) warnings.push('Add provenance.json with creator, date, rights and generation notes before owner approval')
  const selectable = imports?.selectableWhenComplete === true && missing.length === 0 && errors.length === 0 && requiredArtwork.every(id=>assets[id]?.transform?.reviewed === true)
  const manifest = { schemaVersion: 1, id: 'heritage', title: 'Heritage Collection', previewOnly: !selectable, selectable, reviewStatus:imports?.reviewStatus ?? 'development', ignored:imports?.ignored ?? {}, revision: hash(JSON.stringify(assets)).slice(0, 16), provenance, assets, missing, errors, warnings, cardBytes, totalBytes }
  // Failed inputs stay on disk but are excluded: the renderer uses the Classic fallback.
  const serialized = JSON.stringify(manifest, null, 2) + '\n'
  if (JSON.stringify(previous) !== JSON.stringify(manifest)) await atomicWrite(join(output, 'manifest.json'), serialized)
  return { manifest, processed, unchanged, ok: errors.length === 0 && (!requireComplete || missing.length === 0) }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), root = fileURLToPath(new URL('../', import.meta.url))
  const option = name => args.includes(name) ? args[args.indexOf(name) + 1] : undefined
  const result = await processArtwork({ source: resolve(option('--source') ?? join(root, 'assets/source/solitaire/heritage')), output: resolve(option('--output') ?? join(root, 'public/cards/heritage')), resize: args.includes('--resize'), requireComplete: args.includes('--require-complete') })
  if (!option('--output') && !option('--source')) {
    // Importable, minimal build descriptor; public files remain static URL assets.
    const {selectable,errors,cardBytes,revision,assets} = result.manifest
    const descriptor = {selectable,errors,cardBytes,revision,assets:Object.fromEntries(Object.entries(assets).map(([id,asset])=>[id,{file:asset.file,bytes:asset.bytes}]))}
    const path = join(root,'src/games/solitaire/ui/heritage.generated.json')
    const serialized = JSON.stringify(descriptor,null,2)+'\n'
    if (JSON.stringify(await readJson(path)) !== JSON.stringify(descriptor)) await atomicWrite(path,serialized)
  }
  console.log(`Heritage: ${result.processed.length} processed, ${result.unchanged.length} unchanged; ${result.manifest.cardBytes}/700000 card bytes, ${result.manifest.totalBytes} total browser bytes.`)
  if (result.manifest.missing.length) console.log(`Missing (${result.manifest.missing.length}): ${result.manifest.missing.join(', ')}`)
  for (const message of result.manifest.warnings) console.warn(`NOTE ${message}`)
  for (const message of result.manifest.errors) console.error(`INVALID ${message}`)
  if (!result.ok) process.exitCode = 1
}
