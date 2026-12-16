// Archive the exact original procedural placeholders as mono PCM WAV masters.
// Existing masters are immutable; use a new pack name when revising recipes.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { soundEvents } from '../src/audio/catalogue.ts'
import { synthesize } from '../src/audio/synthesis.ts'

const directory = new URL('../assets/source/audio/warm-foundations/', import.meta.url)
await mkdir(directory, { recursive: true })
const entries = []
for (const recipe of new Set(Object.values(soundEvents).map(event => event.recipe))) {
  const pcm = synthesize(recipe, 48000), wav = Buffer.alloc(44 + pcm.length * 3)
  wav.write('RIFF'); wav.writeUInt32LE(wav.length - 8, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(48000, 24); wav.writeUInt32LE(144000, 28)
  wav.writeUInt16LE(3, 32); wav.writeUInt16LE(24, 34); wav.write('data', 36); wav.writeUInt32LE(pcm.length * 3, 40)
  for (let i = 0; i < pcm.length; i++) wav.writeIntLE(Math.round(pcm[i] * 8388607), 44 + i * 3, 3)
  const file = new URL(`${recipe}.wav`, directory)
  let existing
  try { existing = await readFile(file) } catch (error) { if (error.code !== 'ENOENT') throw error }
  if (existing && !existing.equals(wav)) throw Error(`Preserved original differs: ${file.pathname}. Export a new pack.`)
  if (!existing) await writeFile(file, wav)
  const peak = pcm.reduce((maximum, value) => Math.max(maximum, Math.abs(value)), 0)
  const rms = Math.sqrt(pcm.reduce((sum, value) => sum + value * value, 0) / pcm.length)
  entries.push({ recipe, file: `${recipe}.wav`, events: Object.entries(soundEvents).filter(([, value]) => value.recipe === recipe).map(([event]) => event), bytes: wav.length, duration: pcm.length / 48000, sampleRate: 48000, bitDepth: 24, channels: 1, peakDbfs: Number((20 * Math.log10(peak)).toFixed(2)), rmsDbfs: Number((20 * Math.log10(rms)).toFixed(2)), sha256: createHash('sha256').update(wav).digest('hex') })
}
const recipeHash = createHash('sha256').update(await readFile(new URL('../src/audio/synthesis.ts', import.meta.url))).digest('hex')
  const manifest = { pack: 'warm-foundations', creator: 'Codex for ZenPlay', date: '2026-12-11', rights: 'Original procedural synthesis produced for this repository; no third-party samples', tool: 'src/audio/synthesis.ts; deterministic seed 173; 48 kHz mono 24-bit PCM', recipeSha256: recipeHash, optimisation: 'None: browser playback lazily synthesises these exact recipes; archived PCM WAVs are never shipped', reviewStatus: 'ZP08A owner listening and functional acceptance confirmed 11 December 2026; G8A closed', entries }
await writeFile(new URL('provenance.json', directory), JSON.stringify(manifest, null, 2) + '\n')
console.log(`Verified/exported ${entries.length} preserved WAV masters; ${entries.reduce((sum, entry) => sum + entry.bytes, 0)} bytes (not browser downloads).`)
