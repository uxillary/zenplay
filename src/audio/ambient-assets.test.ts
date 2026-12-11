import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { atmospheres } from './atmospheres.ts'

test('original ambient masters, provenance, delivery budgets and illustrated descriptors agree', async () => {
  const directory = new URL('../../', import.meta.url)
  const manifest = JSON.parse(await readFile(new URL('assets/source/audio/quiet-places/provenance.json', directory), 'utf8'))
  for (const item of atmospheres) {
    const entry = manifest.entries.find((entry: { id: string }) => entry.id === item.id)
    assert.ok(entry)
    const master = await readFile(new URL(`assets/source/audio/quiet-places/${entry.master}`, directory))
    assert.equal(createHash('sha256').update(master).digest('hex'), entry.sha256)
    assert.equal(master.readUInt16LE(22), 2); assert.equal(master.readUInt32LE(24), 48000); assert.equal(master.readUInt16LE(34), 24)
    assert.equal(master.readUInt32LE(40) / (48000 * 6), 30)
    assert.ok(entry.peakDbfs <= -6)
    // The boundary is an ordinary adjacent step in the generated texture, not
    // a cut to silence or a large discontinuity in either stereo channel.
    for (const channel of [0, 1]) {
      const first = master.readIntLE(44 + channel * 3, 3) / 8388607
      const last = master.readIntLE(master.length - 6 + channel * 3, 3) / 8388607
      assert.ok(Math.abs(first - last) < .08)
    }
    for (const asset of [item.asset.opus, item.asset.mp3]) {
      const delivery = entry.deliveries.find((output: { file: string }) => output.file === asset)
      const data = await readFile(new URL(`public${asset}`, directory))
      assert.ok(data.length <= 1000000); assert.equal(data.length, delivery.bytes)
      assert.equal(createHash('sha256').update(data).digest('hex'), delivery.sha256)
    }
    const image = await readFile(new URL(`public${item.image}`, directory), 'utf8')
    assert.match(image, /viewBox="0 0 320 200"/); assert.doesNotMatch(image, /<script|<text|https?:\/\/(?!www.w3.org)/)
  }
})
