import sharp from 'sharp'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

// Original vector: four reserve slots and an exposed Ace. No source-sheet edits.
const source = new URL('../assets/source/game-icons/freecell.svg', import.meta.url)
const master = new URL('../assets/generated/game-icons/freecell.png', import.meta.url)
const target = new URL('../public/icons/games/freecell/', import.meta.url)
await mkdir(target, { recursive: true })
const svg = await readFile(source)
await sharp(svg).png().toFile(fileURLToPath(master))
const pngs = []
for (const size of [16, 32, 48, 128, 192, 512]) {
  const png = await sharp(svg).resize(size, size).png().toBuffer()
  await writeFile(new URL(size < 100 ? `favicon-${size}.png` : size === 128 ? 'artwork-128.png' : `icon-${size}.png`, target), png)
  if (size < 100) pngs.push({ size, png })
}
for (const size of [180, 192, 512]) {
  const fraction = size === 180 ? .9 : .54
  const image = await sharp(svg).resize(Math.round(size * fraction)).toBuffer()
  const composite = await sharp({ create: { width: size, height: size, channels: 3, background: '#214f3c' } }).composite([{ input: image, gravity: 'centre' }]).png().toBuffer()
  const full = await sharp(composite).flatten({ background: '#214f3c' }).removeAlpha().png().toBuffer()
  await writeFile(new URL(size === 180 ? 'apple-touch-icon.png' : `icon-${size}-maskable.png`, target), full)
}
const header = Buffer.alloc(6 + 16 * pngs.length)
header.writeUInt16LE(1, 2); header.writeUInt16LE(pngs.length, 4)
let offset = header.length
pngs.forEach(({ size, png }, index) => {
  const start = 6 + index * 16
  header[start] = size; header[start + 1] = size
  header.writeUInt16LE(1, start + 4); header.writeUInt16LE(32, start + 6)
  header.writeUInt32LE(png.length, start + 8); header.writeUInt32LE(offset, start + 12)
  offset += png.length
})
await writeFile(new URL('favicon.ico', target), Buffer.concat([header, ...pngs.map(({ png }) => png)]))
console.log('Generated original FreeCell master and install icons; existing game artwork preserved.')
