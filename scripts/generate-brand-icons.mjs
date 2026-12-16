// Approved concept B. Raster exports derive from detailed and small-size SVG masters.
// Individual game icons are deliberately outside this generator's output.
import sharp from 'sharp'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const target = new URL('../public/icons/', import.meta.url)
await mkdir(target, { recursive: true })
const source = await readFile(new URL('../assets/source/zenplay-brand.svg', import.meta.url), 'utf8')
const small = await readFile(new URL('../assets/source/zenplay-brand-small.svg', import.meta.url), 'utf8')
const foreground = source.replace(/<svg[^>]*>/, '').replace('</svg>', '').replace(/<g id="brand-background">[\s\S]*?<\/g>/, '')
const square = scale => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 100 100" fill="none"><rect width="100" height="100" fill="#355946"/><g transform="translate(${(100 - 100 * scale) / 2} ${(100 - 100 * scale) / 2}) scale(${scale})">${foreground}</g></svg>`)
const pngs = []
for (const size of [16, 32, 48, 192, 512]) {
  const name = size < 100 ? `favicon-${size}` : `icon-${size}`
  const png = await sharp(Buffer.from(size <= 32 ? small : source)).resize(size, size).png().toBuffer()
  await writeFile(new URL(`${name}.png`, target), png)
  if (size < 100) pngs.push({ size, png })
  else await writeFile(new URL(`${name}.svg`, target), source.replace('<svg ', `<svg width="${size}" height="${size}" `))
}
await writeFile(new URL('brand-mark.svg', target), source)
await writeFile(new URL('favicon.svg', target), small)
await sharp(square(1)).resize(180, 180).removeAlpha().png().toFile(fileURLToPath(new URL('apple-touch-icon.png', target)))
await sharp(square(.85)).removeAlpha().png().toFile(fileURLToPath(new URL('icon-512-maskable.png', target)))
const header = Buffer.alloc(6 + 16 * pngs.length)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(pngs.length, 4)
let offset = header.length
pngs.forEach(({ size, png }, index) => {
  const at = 6 + index * 16
  header[at] = size; header[at + 1] = size
  header.writeUInt16LE(1, at + 4); header.writeUInt16LE(32, at + 6)
  header.writeUInt32LE(png.length, at + 8); header.writeUInt32LE(offset, at + 12)
  offset += png.length
})
const ico = Buffer.concat([header, ...pngs.map(({ png }) => png)])
await writeFile(new URL('favicon.ico', target), ico)
await writeFile(new URL('../favicon.ico', target), ico)
console.log('Generated concept B: SVG logo, SVG/PNG/ICO favicons, touch and PWA icons. Game icons preserved.')
