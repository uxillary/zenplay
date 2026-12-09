// Incremental, presentation-only pipeline. Originals are never modified.
import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises'
import { resolve, extname, basename, join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

export const requiredArtwork = ['clubs', 'diamonds', 'hearts', 'spades'].flatMap(suit => ['jack', 'queen', 'king'].map(rank => `${rank}_of_${suit}`)).concat(['back-blue', 'back-red'])
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const recipe = 'heritage-webp-v1-q82-srgb'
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
  const assets = {}, errors = [], warnings = [], unchanged = [], processed = []
  const names = await readdir(source)
  const candidates = new Map()
  for (const name of names) {
    if (['README.md', '.gitkeep', 'provenance.json'].includes(name) || name.startsWith('.')) continue
    const extension = extname(name).toLowerCase(), id = basename(name, extname(name))
    const kind = /^(jack|queen|king)_of_(clubs|diamonds|hearts|spades)$/.test(id) ? 'court'
      : /^back-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) ? 'back'
      : /^felt-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) ? 'texture'
      : id === 'games-room' || /^background-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) ? 'background' : null
    if (!kind || !['.png', '.webp', '.svg'].includes(extension) || name !== name.toLowerCase()) {
      errors.push(`${name}: unsupported filename or format (see assets/README.md)`); continue
    }
    if (candidates.has(id)) { errors.push(`${id}: duplicate source formats; supply one master per asset`); candidates.set(id, null) }
    else candidates.set(id, { name, kind, extension })
  }
  for (const [id, candidate] of candidates) {
    if (!candidate) continue
    const { name, kind, extension } = candidate
    try {
      const bytes = await readFile(join(source, name)), sourceHash = hash(bytes)
      if (extension === '.svg') {
        const svg = bytes.toString('utf8')
        const references = [...svg.matchAll(/\b(?:xlink:)?href\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)].map(match => (match[1] ?? match[2]).trim())
        const paints = [...svg.matchAll(/url\s*\(\s*(["']?)(.*?)\1\s*\)/gi)].map(match => match[2].trim())
        if (/<(?:script|foreignObject|text)\b|\bon\w+\s*=|@import|@font-face|font-family\s*:|expression\s*\(|<!ENTITY|<!DOCTYPE/i.test(svg) || [...references, ...paints].some(reference => !/^#[a-z_][\w:.-]*$/i.test(reference))) throw Error('SVG must be self-contained paths/shapes with no scripts, fonts or external resources; internal gradients/references are supported')
        if ((kind === 'court' || kind === 'back') && !/viewBox\s*=\s*["']0\s+0\s+360\s+540["']/i.test(svg)) throw Error('card SVG requires viewBox="0 0 360 540"')
      }
      const image = sharp(bytes, { limitInputPixels: 80_000_000, density: extension === '.svg' ? 144 : 72 }).rotate()
      const metadata = await image.metadata()
      if (metadata.pages > 1) throw Error('animated/multipage images are not supported')
      let width = metadata.autoOrient?.width ?? metadata.width, height = metadata.autoOrient?.height ?? metadata.height
      const card = kind === 'court' || kind === 'back'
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
      const prior = previous?.assets?.[id], file = `${id}.webp`
      let browserBytes
      if (prior?.sourceHash === sourceHash && prior?.recipe === recipe && prior?.file === file) {
        try { const existing = await readFile(join(output, file)); if (hash(existing) === prior.outputHash) browserBytes = existing } catch { /* Repair deleted/corrupted outputs. */ }
      }
      const skipped = Boolean(browserBytes)
      browserBytes ??= await image.toColourspace('srgb').flatten({ background: '#fffdf6' }).webp({ quality: 82, effort: 6 }).toBuffer()
      const budget = kind === 'background' ? 250_000 : 80_000
      if (browserBytes.length > budget) throw Error(`${browserBytes.length} bytes exceeds ${budget} byte budget`)
      if (!skipped) await atomicWrite(join(output, file), browserBytes)
      assets[id] = { kind, file, width, height, bytes: browserBytes.length, source: name, sourceHash, outputHash: hash(browserBytes), recipe }
      ;(skipped ? unchanged : processed).push(name)
    } catch (error) { errors.push(`${name}: ${error.message}`) }
  }
  const missing = requiredArtwork.filter(id => !assets[id])
  const cardBytes = Object.values(assets).filter(a => a.kind === 'court' || a.kind === 'back').reduce((sum, a) => sum + a.bytes, 0)
  const totalBytes = Object.values(assets).reduce((sum, a) => sum + a.bytes, 0)
  if (cardBytes > 700_000) errors.push(`combined cards/backs: ${cardBytes} bytes exceeds 700000 byte pack budget`)
  if (!provenance?.creator || !provenance?.date || !provenance?.rights) warnings.push('Add provenance.json with creator, date, rights and generation notes before owner approval')
  const manifest = { schemaVersion: 1, id: 'heritage', title: 'Heritage Collection', previewOnly: true, revision: hash(JSON.stringify(assets)).slice(0, 16), provenance, assets, missing, errors, warnings, cardBytes, totalBytes }
  // Failed inputs stay on disk but are excluded: the renderer uses the Classic fallback.
  const serialized = JSON.stringify(manifest, null, 2) + '\n'
  if (JSON.stringify(previous) !== JSON.stringify(manifest)) await atomicWrite(join(output, 'manifest.json'), serialized)
  return { manifest, processed, unchanged, ok: errors.length === 0 && (!requireComplete || missing.length === 0) }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), root = fileURLToPath(new URL('../', import.meta.url))
  const option = name => args.includes(name) ? args[args.indexOf(name) + 1] : undefined
  const result = await processArtwork({ source: resolve(option('--source') ?? join(root, 'assets/source/solitaire/heritage')), output: resolve(option('--output') ?? join(root, 'public/cards/heritage')), resize: args.includes('--resize'), requireComplete: args.includes('--require-complete') })
  console.log(`Heritage: ${result.processed.length} processed, ${result.unchanged.length} unchanged; ${result.manifest.cardBytes}/700000 card bytes, ${result.manifest.totalBytes} total browser bytes.`)
  if (result.manifest.missing.length) console.log(`Missing (${result.manifest.missing.length}): ${result.manifest.missing.join(', ')}`)
  for (const message of result.manifest.warnings) console.warn(`NOTE ${message}`)
  for (const message of result.manifest.errors) console.error(`INVALID ${message}`)
  if (!result.ok) process.exitCode = 1
}
