import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, writeFile, stat, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import sharp from 'sharp'
import { processArtwork, requiredArtwork } from './process-solitaire-artwork.mjs'

const fixture = async run => {
  const root = await mkdtemp(join(tmpdir(), 'zenplay-artwork-'))
  const source = join(root, 'source'), output = join(root, 'browser')
  await mkdir(source)
  try { await run({ source, output }) } finally { await rm(root, { recursive: true, force: true }) }
}
const png = (width = 720, height = 1080, background = '#94603c') => sharp({ create: { width, height, channels: 3, background } }).png().toBuffer()

test('empty incremental delivery reports fourteen missing assets without inventing art', () => fixture(async paths => {
  const result = await processArtwork(paths)
  assert.equal(result.ok, true)
  assert.equal(result.manifest.previewOnly, true)
  assert.deepEqual(result.manifest.missing, requiredArtwork)
  assert.deepEqual(result.manifest.assets, {})
  assert.equal((await processArtwork({ ...paths, requireComplete: true })).ok, false)
  await assert.rejects(processArtwork({ ...paths, output: paths.source }), /preserve originals/)
}))

test('optimises masters, preserves originals and skips verified unchanged outputs and manifest', () => fixture(async paths => {
  const original = await png(), path = join(paths.source, 'queen_of_hearts.png')
  await writeFile(path, original)
  const first = await processArtwork(paths)
  assert.equal(first.manifest.assets.queen_of_hearts.width, 720)
  assert.equal(first.manifest.assets.queen_of_hearts.height, 1080)
  assert.ok(first.manifest.assets.queen_of_hearts.bytes <= 80000)
  assert.deepEqual(await readFile(path), original)
  const file = join(paths.output, 'queen_of_hearts.webp'), manifest = join(paths.output, 'manifest.json')
  const before = [(await stat(file)).mtimeMs, (await stat(manifest)).mtimeMs]
  const next = await processArtwork(paths)
  assert.deepEqual(next.processed, [])
  assert.deepEqual(next.unchanged, ['queen_of_hearts.png'])
  assert.deepEqual([(await stat(file)).mtimeMs, (await stat(manifest)).mtimeMs], before)
  await writeFile(join(paths.source, 'back-blue.png'), await png())
  assert.equal((await processArtwork(paths)).manifest.missing.length, 12)
  await writeFile(file, 'corrupted')
  assert.deepEqual((await processArtwork(paths)).processed, ['queen_of_hearts.png'])
}))

test('rejects wrong names, duplicates, invalid ratios and non-master dimensions; opt-in resizing is proportional', () => fixture(async paths => {
  await writeFile(join(paths.source, 'queen_of_hearts.png'), await png(1440, 2160))
  assert.equal((await processArtwork(paths)).ok, false)
  const resized = await processArtwork({ ...paths, resize: true })
  assert.equal(resized.ok, true)
  const metadata = await sharp(await readFile(join(paths.output, 'queen_of_hearts.webp'))).metadata()
  assert.deepEqual([metadata.width, metadata.height], [720, 1080])
  await writeFile(join(paths.source, 'king_of_hearts.png'), await png(720, 720))
  await writeFile(join(paths.source, 'queen_of_hearts.webp'), await png())
  await writeFile(join(paths.source, 'WrongName.png'), await png())
  const invalid = await processArtwork({ ...paths, resize: true })
  assert.equal(invalid.ok, false)
  assert.equal(invalid.manifest.errors.length, 3)
  assert.deepEqual(invalid.manifest.assets, {})
  assert.ok((await readFile(join(paths.output, 'queen_of_hearts.webp'))).length > 0, 'last output is preserved but excluded from preview')
}))

test('validates self-contained vectors, texture dimensions and backgrounds', () => fixture(async paths => {
  await writeFile(join(paths.source, 'king_of_clubs.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 540"><defs><linearGradient id="gold"><stop stop-color="#b29356"/><stop offset="1" stop-color="#b29356"/></linearGradient></defs><path fill="url(#gold)" d="M20 20h320v500H20z"/></svg>')
  await writeFile(join(paths.source, 'felt-green.png'), await png(512, 512))
  await writeFile(join(paths.source, 'games-room.png'), await png(1920, 1080))
  assert.equal((await processArtwork(paths)).ok, true)
  await writeFile(join(paths.source, 'king_of_clubs.svg'), '<svg viewBox="0 0 360 540"><image href="https://example.com/a.png"/></svg>')
  const invalid = await processArtwork(paths)
  assert.equal(invalid.ok, false)
  assert.ok(!invalid.manifest.assets.king_of_clubs)
  assert.match(invalid.manifest.errors[0], /self-contained/)
}))

test('oversized browser output fails its budget and is not made available', () => fixture(async paths => {
  const bytes = Buffer.alloc(720 * 1080 * 3)
  // Deterministic high entropy imagery cannot accidentally compress like a solid fixture.
  let seed = 12345
  for (let i = 0; i < bytes.length; i++) { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; bytes[i] = seed & 255 }
  await writeFile(join(paths.source, 'back-noisy.png'), await sharp(bytes, { raw: { width: 720, height: 1080, channels: 3 } }).png().toBuffer())
  const result = await processArtwork(paths)
  assert.equal(result.ok, false)
  assert.match(result.manifest.errors[0], /budget/)
  assert.deepEqual(result.manifest.assets, {})
}))

test('explicit imports preserve named originals, fit/pad proportionally, reject uncleared corners and allow cropped derivations', () => fixture(async paths => {
  const original = await png(1024,1536), name='Owner supplied.png'
  await writeFile(join(paths.source,name),original)
  const config={browserWidth:360,quality:78,selectableWhenComplete:true,assets:{queen_of_hearts:{source:name,inset:0,fit:'contain',reviewed:true}}}
  await writeFile(join(paths.source,'imports.json'),JSON.stringify(config))
  assert.equal((await processArtwork(paths)).ok,false,'full-bleed ink must fail corner clearance')
  const paddedMaster=await sharp(original).resize(600,900).extend({left:212,right:212,top:318,bottom:318,background:'#fffdf6'}).png().toBuffer()
  await writeFile(join(paths.source,name),paddedMaster)
  config.assets.queen_of_hearts.inset=72
  config.assets.queen_of_hearts.crop={left:20,top:30,width:984,height:1476}
  await writeFile(join(paths.source,'imports.json'),JSON.stringify(config))
  const result=await processArtwork(paths)
  assert.equal(result.ok,true)
  assert.equal(result.manifest.selectable,false,'one valid card must not advertise a complete collection')
  assert.deepEqual([result.manifest.assets.queen_of_hearts.width,result.manifest.assets.queen_of_hearts.height],[360,540])
  assert.equal(result.manifest.assets.queen_of_hearts.inspection.cornerInkPixels,0)
  assert.deepEqual(await readFile(join(paths.source,name)),paddedMaster)
  assert.deepEqual((await processArtwork(paths)).unchanged,[name])
}))
