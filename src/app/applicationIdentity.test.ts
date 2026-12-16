import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { inflateSync } from 'node:zlib'
import { gameCatalogue } from './gameCatalogue.ts'
import { identityLinks, manifestForGame, rootIdentity } from './applicationIdentity.ts'
import { identityForNavigation } from './routeIdentity.ts'
import { canonicalPathForRequest } from './navigation.ts'

const asset = (path: string) => readFileSync(new URL(`../..${path}`, import.meta.url))
const pngSize = (data: Buffer) => {
  assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  return [data.readUInt32BE(16), data.readUInt32BE(20)]
}

// Decode RGB PNG scanlines to test the actual maskable pixels, independently of
// the Python generator. Only maskable RGB files need this small format reader.
const rgbPixels = (data: Buffer) => {
  const [width, height] = pngSize(data)
  assert.equal(data[24], 8); assert.equal(data[25], 2, 'Opaque RGB, no alpha channel')
  const chunks: Buffer[] = []
  for (let at = 8; at < data.length;) {
    const length = data.readUInt32BE(at)
    if (data.toString('ascii', at + 4, at + 8) === 'IDAT') chunks.push(data.subarray(at + 8, at + 8 + length))
    at += length + 12
  }
  const raw = inflateSync(Buffer.concat(chunks)), stride = width * 3, pixels = Buffer.alloc(height * stride)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]
    for (let x = 0; x < stride; x++) {
      const at = y * stride + x, a = x >= 3 ? pixels[at - 3] : 0, b = y ? pixels[at - stride] : 0, c = y && x >= 3 ? pixels[at - stride - 3] : 0
      const p = a + b - c, pa = Math.abs(p-a), pb = Math.abs(p-b), pc = Math.abs(p-c)
      const predictor = [0, a, b, Math.floor((a+b)/2), pa <= pb && pa <= pc ? a : pb <= pc ? b : c][filter]
      assert.notEqual(predictor, undefined)
      pixels[at] = (raw[y*(stride+1)+1+x] + predictor) & 255
    }
  }
  return { width, pixels }
}

test('all registered game identities have stable unique IDs, real launch routes and complete manifests', () => {
  const stableIds = ['solitaire', 'freecell', 'sudoku', 'pairs', 'word-search', 'noughts-crosses', 'fifteen', 'mahjong', 'flags', 'nonograms'].map(id => `/games/${id}/`)
  assert.deepEqual(gameCatalogue.map(game => game.identity.id), stableIds)
  assert.equal(new Set(stableIds).size, gameCatalogue.length)
  for (const game of gameCatalogue) {
    const manifest = manifestForGame(game)
    assert.equal(manifest.start_url, game.target)
    assert.equal(canonicalPathForRequest(manifest.start_url), game.target)
    assert.ok(manifest.start_url.startsWith(manifest.scope))
    assert.notEqual(manifest.id, rootIdentity.id)
    assert.equal(manifest.name, game.name)
    assert.ok(manifest.short_name && manifest.description)
    assert.equal(manifest.display, 'standalone')
    for (const colour of [manifest.theme_color, manifest.background_color]) assert.match(colour, /^#[0-9a-f]{6}$/)
    assert.deepEqual(new Set(manifest.icons.map(icon => icon.purpose)), new Set(['any', 'maskable']))
    for (const icon of manifest.icons) {
      assert.equal(pngSize(asset(`/public${icon.src}`)).join('x'), icon.sizes)
      assert.equal(icon.type, 'image/png')
    }
  }
})

test('every favicon, touch icon, web image and native master exists at its specified dimensions', () => {
  for (const { id } of gameCatalogue) {
    const base = `/public/icons/games/${id}`
    for (const [name, size] of [['favicon-16',16], ['favicon-32',32], ['favicon-48',48], ['apple-touch-icon',180], ['artwork-128',128], ['icon-192',192], ['icon-512',512]] as const) {
      assert.deepEqual(pngSize(asset(`${base}/${name}.png`)), [size, size], `${id}/${name}`)
    }
    const ico = asset(`${base}/favicon.ico`)
    assert.equal(ico.readUInt16LE(2), 1)
    assert.equal(ico.readUInt16LE(4), 3)
    assert.deepEqual([ico[6], ico[22], ico[38]], [16,32,48])
    const [width, height] = pngSize(asset(`/assets/generated/game-icons/${id}.png`))
    if (id === 'nonograms') assert.deepEqual([width, height], [512, 512], 'Original vector master keeps native resolution')
    else assert.ok(width >= 400 && width <= 411 && height >= 400 && height <= 410, 'Masters keep native resolution')
  }
})

test('maskable assets are opaque and all illustration pixels fit within the central r=40% safe circle', () => {
  for (const { id } of gameCatalogue) for (const size of [192,512]) {
    const { width, pixels } = rgbPixels(asset(`/public/icons/games/${id}/icon-${size}-maskable.png`))
    const background = pixels.subarray(0,3)
    assert.deepEqual([width,width], [size,size])
    for (let y=0; y<size; y++) for (let x=0; x<size; x++) {
      if (Math.hypot(x+.5-size/2, y+.5-size/2) <= .4*size) continue
      assert.ok(pixels.subarray((y*size+x)*3,(y*size+x)*3+3).equals(background), `${id}: illustration outside safe zone`)
    }
  }
})

test('the approved ZenPlay brand exports complete favicon, touch and safely cropped install assets', () => {
  for (const [name, size] of [['favicon-16',16], ['favicon-32',32], ['favicon-48',48], ['apple-touch-icon',180], ['icon-192',192], ['icon-512',512]] as const) {
    assert.deepEqual(pngSize(asset(`/public/icons/${name}.png`)), [size, size], name)
  }
  const ico = asset('/public/icons/favicon.ico')
  assert.equal(ico.readUInt16LE(2), 1)
  assert.equal(ico.readUInt16LE(4), 3)
  assert.deepEqual([ico[6], ico[22], ico[38]], [16,32,48])
  const { width, pixels } = rgbPixels(asset('/public/icons/icon-512-maskable.png'))
  const background = pixels.subarray(0, 3)
  for (let y = 0; y < width; y++) for (let x = 0; x < width; x++) {
    if (Math.hypot(x + .5 - width / 2, y + .5 - width / 2) <= .4 * width) continue
    assert.ok(pixels.subarray((y * width + x) * 3, (y * width + x) * 3 + 3).equals(background), 'Brand illustration stays inside maskable safe circle')
  }
})

test('Home, utilities and unknown routes restore the ZenPlay identity independently of game icons', () => {
  assert.deepEqual([rootIdentity.id, rootIdentity.startUrl, rootIdentity.scope, rootIdentity.name], ['/', '/', '/', 'ZenPlay'])
  assert.equal(rootIdentity.manifest, '/manifest.webmanifest')
  assert.equal(rootIdentity.icons.favicon, '/icons/favicon.svg')
  for (const screen of ['home','settings','profile','support','install','not-found']) assert.equal(identityForNavigation({ screen, gameId: null }), rootIdentity)
  for (const game of gameCatalogue) {
    assert.equal(identityForNavigation({ screen: 'game', gameId: game.id }), game.identity)
    assert.equal(identityLinks(game.identity).filter(link => link.rel === 'manifest').length, 1)
  }
})
